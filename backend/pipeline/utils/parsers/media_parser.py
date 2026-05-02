import os
import math
import base64
import tempfile
from pydub import AudioSegment
from typing import List, Optional
from pipeline.utils.common.base_parser import BaseStatefulParser
from pipeline.ingestion_models import Branch
from pipeline.utils.core.helper_fns import deserialize_branch
from pipeline.utils.core.text_splitter import RecursiveCharacterTextSplitter

class StatefulMediaParser(BaseStatefulParser):
    """Parses video and audio files using Gemma 4 transcription and stateful parsing."""
    
    def __init__(self, document_id: str, file_path: str):
        super().__init__(document_id, file_path, checkpoint_suffix="_media")

    def _extract_audio_and_transcribe(self) -> List[dict]:
        """Extract audio if video, and transcribe using Gemma 4 multimodal API."""
        audio_path = self.file_path

        # If it's a video, extract audio using moviepy
        if self.file_path.lower().endswith(('.mp4', '.avi', '.mov', '.mkv')):
            from moviepy.editor import VideoFileClip
            print(f"Extracting audio from video: {self.file_path}")
            video = VideoFileClip(self.file_path)
            audio_path = f"{self.document_id}_extracted.mp3"
            video.audio.write_audiofile(audio_path, logger=None)
            video.close()

        print("Loading audio for transcription...")
        audio = AudioSegment.from_file(audio_path)
        
        # Gemma 4 supports 30-second segments
        chunk_length_ms = 30 * 1000
        audio_chunks = [audio[i:i + chunk_length_ms] for i in range(0, len(audio), chunk_length_ms)]
        
        segments = []
        for idx, chunk in enumerate(audio_chunks):
            start_sec = (idx * 30)
            end_sec = start_sec + (len(chunk) / 1000.0)
            timestamp_str = f"{int(start_sec // 60):02d}:{int(start_sec % 60):02d} - {int(end_sec // 60):02d}:{int(end_sec % 60):02d}"
            
            print(f"Transcribing segment {idx + 1}/{len(audio_chunks)} ({timestamp_str})...")
            with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as temp_audio:
                chunk.export(temp_audio.name, format="mp3")
                temp_audio_name = temp_audio.name

            try:
                with open(temp_audio_name, "rb") as f:
                    audio_b64 = base64.b64encode(f.read()).decode("utf-8")
                
                response = self.tree_builder.client.chat.completions.create(
                    model=self.tree_builder.model,
                    messages=[
                        {
                            "role": "user",
                            "content": [
                                {"type": "text", "text": "Transcribe the following speech segment strictly into English text. Respond only with the transcript."},
                                {
                                    "type": "input_audio",
                                    "input_audio": {
                                        "data": audio_b64,
                                        "format": "mp3"
                                    }
                                }
                            ]
                        }
                    ]
                )
                transcript = response.choices[0].message.content
                if transcript:
                    segments.append({
                        "text": transcript.strip(),
                        "timestamp": timestamp_str
                    })
            except Exception as e:
                print(f"Error transcribing segment {idx + 1}: {e}")
            finally:
                if os.path.exists(temp_audio_name):
                    os.remove(temp_audio_name)

        # Cleanup extracted audio
        if audio_path != self.file_path and os.path.exists(audio_path):
            os.remove(audio_path)

        return segments

    def process_media_statefully(self, n_value: Optional[int] = None) -> Branch:
        """Main loop for stateful media parsing."""
        import json
        transcript_path = f"{self.document_id}_transcript.json"
        
        if os.path.exists(transcript_path):
            print("Loading existing transcript segments...")
            with open(transcript_path, "r", encoding="utf-8") as f:
                segments = json.load(f)
        else:
            segments = self._extract_audio_and_transcribe()
            with open(transcript_path, "w", encoding="utf-8") as f:
                json.dump(segments, f, ensure_ascii=False, indent=2)

        # 1. Join segments and track character offsets for timestamp mapping
        full_text = ""
        offset_map = []
        for s in segments:
            start_idx = len(full_text)
            full_text += s["text"] + " "
            end_idx = len(full_text)
            offset_map.append({
                "start": start_idx,
                "end": end_idx,
                "timestamp": s["timestamp"]
            })

        # 2. Use RecursiveCharacterTextSplitter for semantic chunking
        print("Splitting transcript into semantic pages...")
        splitter = RecursiveCharacterTextSplitter(chunk_size=2000, chunk_overlap=200)
        chunks = splitter.split_text(full_text)
        
        # 3. Map chunks back to timestamps
        pages_data = []
        last_found_idx = 0
        for chunk in chunks:
            # Find the actual start/end in the full text
            chunk_start = full_text.find(chunk, last_found_idx)
            if chunk_start == -1: # Fallback
                chunk_start = last_found_idx
            chunk_end = chunk_start + len(chunk)
            last_found_idx = chunk_start
            
            # Find which segments this chunk overlaps with
            overlapping_timestamps = []
            for entry in offset_map:
                if not (chunk_end <= entry["start"] or chunk_start >= entry["end"]):
                    overlapping_timestamps.append(entry["timestamp"])
            
            if overlapping_timestamps:
                # Merge the range: [Start of first segment] - [End of last segment]
                start_ts = overlapping_timestamps[0].split(" - ")[0]
                end_ts = overlapping_timestamps[-1].split(" - ")[1]
                page_timestamp = f"{start_ts} - {end_ts}"
            else:
                page_timestamp = "Unknown"
                
            pages_data.append({"text": chunk, "timestamp": page_timestamp})

        print(f"Total semantic 'pages' created from media: {len(pages_data)}")

        master_document_branch = Branch(
            header=f"Document: {self.document_id}",
            summary="",
            content=None,
            children=[],
            page_number=1,
            document_id=self.document_id
        )

        checkpoint = self._load_checkpoint()
        if checkpoint:
            resume_from = checkpoint["completed_pages"]
            current_active_header = checkpoint["last_header"]
            restored = [deserialize_branch(b) for b in checkpoint["branches"]]
            master_document_branch.children.extend(restored)
            print(f"Resuming from checkpoint at page {resume_from + 1} ({resume_from} pages parsed).")
        else:
            resume_from = 0
            current_active_header = "Introduction"

        for page_num, page in enumerate(pages_data, start=1):
            if page_num <= resume_from:
                continue

            print(f"Processing Segment {page_num}/{len(pages_data)} ({page['timestamp']})...")
            page_branches = self.tree_builder.build_branch_recursive(
                text=page["text"],
                current_page=page_num,
                previous_context=current_active_header,
                metadata={"timestamp": page["timestamp"]}
            )
            master_document_branch.children.extend(page_branches)
            last_leaf = self._get_last_leaf_node(page_branches[-1]) if page_branches else None
            if last_leaf:
                current_active_header = last_leaf.header

            self._save_checkpoint(
                completed_pages=page_num,
                branches=master_document_branch.children,
                last_header=current_active_header
            )

        print("Media fully parsed. Rolling up summaries...")
        self.tree_builder.summarize_tree_recursive(master_document_branch)

        if n_value is not None:
            N = n_value
            print(f"Clustering tree (N={N} — provided via parameter)...")
        else:
            N = max(3, min(8, math.ceil(len(pages_data) / 10)))
            print(f"Clustering tree (N={N} — auto-tuned for {len(pages_data)}-page document)...")
        
        self.tree_builder.cluster_tree_recursive(master_document_branch, N=N)

        self._clear_checkpoint()
        return master_document_branch

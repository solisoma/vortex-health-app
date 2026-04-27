import os
import math
import base64
import tempfile
from pydub import AudioSegment
from .common.base_parser import BaseStatefulParser
from ..ingestion_models import Branch
from .helper_fns import deserialize_branch
from .text_splitter import RecursiveCharacterTextSplitter

class StatefulMediaParser(BaseStatefulParser):
    """Parses video and audio files using Gemma 4 transcription and stateful parsing."""
    
    def __init__(self, document_id: str, file_path: str):
        super().__init__(document_id, file_path, checkpoint_suffix="_media")

    def _extract_audio_and_transcribe(self) -> str:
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
        
        full_transcript = []
        for idx, chunk in enumerate(audio_chunks):
            print(f"Transcribing chunk {idx + 1}/{len(audio_chunks)} with Gemma 4...")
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
                    full_transcript.append(transcript.strip())
            except Exception as e:
                print(f"Error transcribing chunk {idx + 1} with Gemma 4: {e}")
            finally:
                if os.path.exists(temp_audio_name):
                    os.remove(temp_audio_name)

        # Cleanup extracted audio if we created one
        if audio_path != self.file_path and os.path.exists(audio_path):
            os.remove(audio_path)

        return " ".join(full_transcript)

    def process_media_statefully(self) -> Branch:
        """Main loop for stateful Media parsing."""
        transcript_path = f"{self.document_id}_transcript.txt"
        
        if os.path.exists(transcript_path):
            print("Loading existing transcript...")
            with open(transcript_path, "r", encoding="utf-8") as f:
                full_text = f.read()
        else:
            full_text = self._extract_audio_and_transcribe()
            with open(transcript_path, "w", encoding="utf-8") as f:
                f.write(full_text)

        print("Splitting transcript into 'pages'...")
        splitter = RecursiveCharacterTextSplitter(chunk_size=2000, chunk_overlap=200)
        pages = splitter.split_text(full_text)
        print(f"Total 'pages' created from media: {len(pages)}")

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

        for page_num, page_text in enumerate(pages, start=1):
            if page_num <= resume_from:
                continue

            print(f"Processing Page {page_num}/{len(pages)}...")
            page_branches = self.tree_builder.build_branch_recursive(
                text=page_text,
                current_page=page_num,
                previous_context=current_active_header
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

        N = max(3, min(8, math.ceil(len(pages) / 10)))
        print(f"Clustering tree (N={N} — auto-tuned for {len(pages)}-page document)...")
        self.tree_builder.cluster_tree_recursive(master_document_branch, N=N)

        self._clear_checkpoint()
        return master_document_branch

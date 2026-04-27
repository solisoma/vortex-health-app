import json
import os
from typing import List, Optional
from .ingestion_models import Branch
from .tree_builder import TreeBuilder


def _serialize_branch(node: Branch) -> dict:
    """Serialize a Branch to JSON-safe dict, excluding circular parent refs."""
    return {
        "header": node.header,
        "summary": node.summary,
        "content": node.content,
        "page_number": node.page_number,
        "document_id": node.document_id,
        "children": [_serialize_branch(c) for c in (node.children or [])],
    }


def _deserialize_branch(data: dict) -> Branch:
    """Reconstruct a Branch tree from a serialized dict and wire parent links."""
    children = [_deserialize_branch(c) for c in data.get("children", [])]
    node = Branch(
        header=data["header"],
        summary=data.get("summary", ""),
        content=data.get("content"),
        page_number=data.get("page_number"),
        document_id=data.get("document_id"),
        children=children,
    )
    for child in children:
        child.parent = node
    return node


class StatefulPDFParser:
    def __init__(self, document_id: str, file_path: str):
        self.document_id = document_id
        self.file_path = file_path
        self.tree_builder = TreeBuilder(document_id=document_id)
        self._checkpoint_path = f"{document_id}_checkpoint.json"

    # ── Checkpoint helpers ──────────────────────────────────────────────────

    def _save_checkpoint(self, completed_pages: int, branches: List[Branch], last_header: str):
        """Persist parsed branches after each page so we can resume on crash."""
        data = {
            "completed_pages": completed_pages,
            "last_header": last_header,
            "branches": [_serialize_branch(b) for b in branches],
        }
        with open(self._checkpoint_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    def _load_checkpoint(self) -> Optional[dict]:
        """Return checkpoint data if a previous run was interrupted, else None."""
        if os.path.exists(self._checkpoint_path):
            with open(self._checkpoint_path, "r", encoding="utf-8") as f:
                return json.load(f)
        return None

    def _clear_checkpoint(self):
        if os.path.exists(self._checkpoint_path):
            os.remove(self._checkpoint_path)

    # ── PDF extraction ──────────────────────────────────────────────────────

    def _extract_pages_from_pdf(self) -> List[str]:
        """
        Extract text strictly page-by-page using pypdf.
        Returns a list of strings, where index 0 is Page 1.
        """
        import pypdf
        pages = []
        try:
            with open(self.file_path, 'rb') as file:
                reader = pypdf.PdfReader(file)
                for page in reader.pages:
                    text = page.extract_text()
                    if text:
                        pages.append(text)
        except Exception as e:
            print(f"Error reading PDF {self.file_path}: {e}")
        return pages

    # ── Main pipeline ───────────────────────────────────────────────────────

    def process_pdf_statefully(self) -> Branch:
        """
        Reads a PDF page by page with checkpoint recovery.
        If a previous run was interrupted, resumes from the last completed page.
        Passes the last active header as context so the LLM handles page breaks correctly.
        """
        pages = self._extract_pages_from_pdf()

        master_document_branch = Branch(
            header=f"Document: {self.document_id}",
            summary="",
            content=None,
            children=[],
            page_number=1,
            document_id=self.document_id
        )

        # ── Resume from checkpoint if one exists ──
        checkpoint = self._load_checkpoint()
        if checkpoint:
            resume_from = checkpoint["completed_pages"]
            current_active_header = checkpoint["last_header"]
            restored = [_deserialize_branch(b) for b in checkpoint["branches"]]
            master_document_branch.children.extend(restored)
            print(f"Resuming from checkpoint at page {resume_from + 1} "
                  f"({resume_from} pages already parsed).")
        else:
            resume_from = 0
            current_active_header = "Introduction"

        # ── Parse pages (skip already-processed ones) ──
        for page_num, page_text in enumerate(pages, start=1):
            if page_num <= resume_from:
                continue  # Already processed in a previous run

            print(f"Processing Page {page_num}/{len(pages)}...")
            page_branches = self.tree_builder.build_branch_recursive(
                text=page_text,
                current_page=page_num,
                previous_context=current_active_header
            )
            master_document_branch.children.extend(page_branches)
            last_leaf = self._get_last_leaf_node(page_branches[-1])
            if last_leaf:
                current_active_header = last_leaf.header

            # Save checkpoint after every successfully parsed page
            self._save_checkpoint(
                completed_pages=page_num,
                branches=master_document_branch.children,
                last_header=current_active_header
            )

        print("Document fully parsed. Rolling up summaries...")
        self.tree_builder.summarize_tree_recursive(master_document_branch)

        # N is a hyperparameter: larger docs benefit from a higher fanout
        # so the tree doesn't grow too deep. Tune as needed.
        # Formula: N = clamp(ceil(pages / 10), min=3, max=8)
        import math
        N = max(3, min(8, math.ceil(len(pages) / 10)))
        print(f"Clustering tree (N={N} — auto-tuned for {len(pages)}-page document)...")
        self.tree_builder.cluster_tree_recursive(master_document_branch, N=N)

        self._clear_checkpoint()

        return master_document_branch

    def _get_last_leaf_node(self, node: Branch) -> Branch:
        """Helper function to find the very last active section on a page."""
        if not node.children:
            return node
        return self._get_last_leaf_node(node.children[-1])

class StatefulMediaParser:
    def __init__(self, document_id: str, file_path: str):
        self.document_id = document_id
        self.file_path = file_path
        self.tree_builder = TreeBuilder(document_id=document_id)
        self._checkpoint_path = f"{document_id}_media_checkpoint.json"

    # ── Checkpoint helpers ──────────────────────────────────────────────────
    def _save_checkpoint(self, completed_pages: int, branches: List[Branch], last_header: str):
        data = {
            "completed_pages": completed_pages,
            "last_header": last_header,
            "branches": [_serialize_branch(b) for b in branches],
        }
        with open(self._checkpoint_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    def _load_checkpoint(self) -> Optional[dict]:
        if os.path.exists(self._checkpoint_path):
            with open(self._checkpoint_path, "r", encoding="utf-8") as f:
                return json.load(f)
        return None

    def _clear_checkpoint(self):
        if os.path.exists(self._checkpoint_path):
            os.remove(self._checkpoint_path)

    # ── Media extraction ────────────────────────────────────────────────────
    def _extract_audio_and_transcribe(self) -> str:
        """
        Extract audio using moviepy, and transcribe using OpenAI Whisper.
        Since Whisper has a 25MB limit, we use pydub to split it if needed.
        """
        import tempfile
        import os
        from pydub import AudioSegment

        audio_path = self.file_path

        # If it's a video, extract audio
        if self.file_path.lower().endswith(('.mp4', '.avi', '.mov', '.mkv')):
            from moviepy.editor import VideoFileClip
            print(f"Extracting audio from video: {self.file_path}")
            video = VideoFileClip(self.file_path)
            audio_path = f"{self.document_id}_extracted.mp3"
            video.audio.write_audiofile(audio_path, logger=None)
            video.close()

        # Load audio using pydub to handle large files
        print("Loading audio for transcription...")
        audio = AudioSegment.from_file(audio_path)
        
        # Gemma 4 supports native audio input. We chunk into 30-second segments.
        chunk_length_ms = 30 * 1000
        audio_chunks = [audio[i:i + chunk_length_ms] for i in range(0, len(audio), chunk_length_ms)]
        
        full_transcript = []
        import base64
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

        if audio_path != self.file_path and os.path.exists(audio_path):
            os.remove(audio_path)

        return " ".join(full_transcript)

    # ── Main pipeline ───────────────────────────────────────────────────────
    def process_media_statefully(self) -> Branch:
        """
        Reads, transcribes, chunks, and parses media with checkpoint recovery.
        """
        # We need the text splitter to divide the transcript into page-sized chunks
        from .text_splitter import RecursiveCharacterTextSplitter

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
            restored = [_deserialize_branch(b) for b in checkpoint["branches"]]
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

        import math
        N = max(3, min(8, math.ceil(len(pages) / 10)))
        print(f"Clustering tree (N={N} — auto-tuned for {len(pages)}-page document)...")
        self.tree_builder.cluster_tree_recursive(master_document_branch, N=N)

        self._clear_checkpoint()

        return master_document_branch

    def _get_last_leaf_node(self, node: Branch) -> Branch:
        if not node.children:
            return node
        return self._get_last_leaf_node(node.children[-1])

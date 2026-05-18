from typing import Generator, Optional
from pipeline.utils.parsers.document_parser import StatefulDocumentParser
from pipeline.utils.parsers.extractors import extract_pdf_pages, extract_docx_pages
from .ingestion_models import Branch

class Ingestor:
    """
    Main orchestrator for the ingestion pipeline.
    Routes documents to the appropriate parser based on file extension.
    """
    
    @staticmethod
    def process_file(document_id: str, file_path: str, n_value: Optional[int] = None, cancel_event=None) -> Generator[str, None, Branch]:
        """
        Determines the file type and executes the corresponding stateful parsing pipeline with progress streaming.
        """
        ext = file_path.lower()

        if ext.endswith('.pdf'):
            parser = StatefulDocumentParser(document_id, file_path, cancel_event=cancel_event)
            return (yield from parser.process_document_statefully(extractor_func=extract_pdf_pages, n_value=n_value))

        elif ext.endswith(('.docx', '.doc')):
            parser = StatefulDocumentParser(document_id, file_path, cancel_event=cancel_event)
            return (yield from parser.process_document_statefully(extractor_func=extract_docx_pages, n_value=n_value))
            
        elif ext.endswith(('.mp4', '.avi', '.mov', '.mkv', '.mp3', '.wav', '.m4a')):
            # Lazy import to avoid loading pydub/audioop unless actually processing media
            from pipeline.utils.parsers.media_parser import StatefulMediaParser
            parser = StatefulMediaParser(document_id, file_path)
            return (yield from parser.process_media_statefully(n_value=n_value))
            
        else:
            raise ValueError(f"Unsupported file format: {ext}")

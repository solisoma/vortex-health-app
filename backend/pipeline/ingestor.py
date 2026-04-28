from typing import Union, Optional
from pipeline.utils.parsers.pdf_parser import StatefulPDFParser
from pipeline.utils.parsers.media_parser import StatefulMediaParser
from .ingestion_models import Branch

class Ingestor:
    """
    Main orchestrator for the ingestion pipeline.
    Routes documents to the appropriate parser based on file extension.
    """
    
    @staticmethod
    def process_file(document_id: str, file_path: str, n_value: Optional[int] = None) -> Branch:
        """
        Determines the file type and executes the corresponding stateful parsing pipeline.
        """
        ext = file_path.lower()
        
        # Route to PDF Parser
        if ext.endswith('.pdf'):
            print(f"--- Starting PDF Ingestion Pipeline for: {document_id} ---")
            parser = StatefulPDFParser(document_id, file_path)
            return parser.process_pdf_statefully(n_value=n_value)
            
        # Route to Media Parser
        elif ext.endswith(('.mp4', '.avi', '.mov', '.mkv', '.mp3', '.wav', '.m4a')):
            print(f"--- Starting Media Ingestion Pipeline for: {document_id} ---")
            parser = StatefulMediaParser(document_id, file_path)
            return parser.process_media_statefully(n_value=n_value)
            
        else:
            raise ValueError(f"Unsupported file format: {ext}")

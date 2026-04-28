from typing import Union, Optional
from pipeline.utils.parsers.document_parser import StatefulDocumentParser
from pipeline.utils.parsers.extractors import extract_pdf_pages, extract_docx_pages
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
        
        # Route to Universal Document Parser for text-based formats
        if ext.endswith('.pdf'):
            print(f"--- Starting PDF Ingestion Pipeline for: {document_id} ---")
            parser = StatefulDocumentParser(document_id, file_path)
            return parser.process_document_statefully(extractor_func=extract_pdf_pages, n_value=n_value)
            
        elif ext.endswith(('.docx', '.doc')):
            print(f"--- Starting DOCX Ingestion Pipeline for: {document_id} ---")
            parser = StatefulDocumentParser(document_id, file_path)
            return parser.process_document_statefully(extractor_func=extract_docx_pages, n_value=n_value)
            
        # Route to Media Parser
        elif ext.endswith(('.mp4', '.avi', '.mov', '.mkv', '.mp3', '.wav', '.m4a')):
            print(f"--- Starting Media Ingestion Pipeline for: {document_id} ---")
            parser = StatefulMediaParser(document_id, file_path)
            return parser.process_media_statefully(n_value=n_value)
            
        else:
            raise ValueError(f"Unsupported file format: {ext}")

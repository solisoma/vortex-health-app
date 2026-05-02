import os
import shutil
from fastapi import UploadFile
from sqlalchemy.orm import Session
from db.models import DocumentTree

class DocumentService:
    @staticmethod
    def list_documents(db: Session):
        return db.query(DocumentTree).order_by(DocumentTree.created_at.desc()).all()

    @staticmethod
    def ingest_document(document_id: str, file: UploadFile):
        from pipeline.ingestor import Ingestor
        from core.utils import serialize_data
        
        # Ensure uploads directory exists in the backend folder
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(os.path.dirname(current_dir))
        upload_dir = os.path.join(backend_dir, "uploads")
        
        if not os.path.exists(upload_dir):
            os.makedirs(upload_dir, exist_ok=True)
            print(f"[Ingestion] Created directory: {upload_dir}")
        
        # Save the uploaded file temporarily (sanitize filename)
        # We MUST have a fallback if filename is empty, otherwise open() fails.
        raw_filename = file.filename or ""
        filename = os.path.basename(raw_filename)
        if not filename:
            import time
            filename = f"upload_{int(time.time())}.dat"
            
        temp_path = os.path.join(upload_dir, filename)
        print(f"[Ingestion] Saving temp file to: {temp_path}")
        
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        try:
            # Run the ingestion pipeline as a generator
            gen = Ingestor.process_file(document_id=document_id, file_path=temp_path)
            while True:
                try:
                    update = next(gen)
                    yield serialize_data("progress", update)
                except StopIteration:
                    break

            yield serialize_data("result", {"document_id": document_id, "message": "Ingested successfully."})
        finally:
            # Clean up the temporary file
            if os.path.exists(temp_path):
                os.remove(temp_path)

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
    def ingest_document(document_id: str, n_value: int, file: UploadFile):
        from pipeline.ingestor import Ingestor
        from pipeline.utils.storage.storage_manager import StorageManager
        from pipeline.utils.core.helper_fns import serialize_branch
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
            gen = Ingestor.process_file(document_id=document_id, file_path=temp_path, n_value=n_value)
            branch_result = None
            while True:
                try:
                    update = next(gen)
                    yield serialize_data("progress", update)
                except StopIteration as e:
                    # The generator returns a Branch object via 'return'
                    branch_result = e.value
                    break

            # Persist the document tree to the database
            if branch_result is not None:
                tree_data = serialize_branch(branch_result)
                StorageManager.save_document_tree(
                    document_id=document_id,
                    tree_data=tree_data,
                    file_name=filename,
                    n_value=n_value,
                )
                print(f"[Ingestion] Document '{document_id}' saved to database.")

            yield serialize_data("result", {"document_id": document_id, "message": "Ingested successfully."})
        finally:
            # Clean up the temporary file
            if os.path.exists(temp_path):
                os.remove(temp_path)
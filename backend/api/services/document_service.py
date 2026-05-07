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
    def get_document_metadata(db: Session, document_id: str):
        tree = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
        if not tree:
            return None
        return {
            "document_id": tree.document_id,
            "file_name": tree.file_name,
            "created_at": tree.created_at,
            "n_value": tree.n_value,
        }

    @staticmethod
    def get_document_file_path(db: Session, document_id: str):
        tree = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
        if not tree:
            return None
            
        file_name = tree.file_name or ""
        _, ext = os.path.splitext(file_name)
        
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(os.path.dirname(current_dir))
        file_path = os.path.join(backend_dir, "uploads", f"{document_id}{ext}")
        
        if os.path.exists(file_path):
            return file_path
        return None

    @staticmethod
    def ingest_document(document_id: str, n_value: int, file: UploadFile):
        from pipeline.ingestor import Ingestor
        from core.utils import serialize_data
        from pipeline.utils.storage.storage_manager import StorageManager
        from pipeline.utils.core.helper_fns import serialize_branch

        # Ensure uploads directory exists in the backend folder
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(os.path.dirname(current_dir))
        upload_dir = os.path.join(backend_dir, "uploads")
        
        if not os.path.exists(upload_dir):
            os.makedirs(upload_dir, exist_ok=True)
            print(f"[Ingestion] Created directory: {upload_dir}")
        
        # Use document_id as the stored filename to guarantee uniqueness and easy retrieval
        raw_filename = file.filename or ""
        _, ext = os.path.splitext(raw_filename)
        if not ext:
            ext = ".dat"
            
        stored_filename = f"{document_id}{ext}"
        file_path = os.path.join(upload_dir, stored_filename)
        print(f"[Ingestion] Saving permanent file to: {file_path}")
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        try:
            # Run the ingestion pipeline as a generator
            gen = Ingestor.process_file(document_id=document_id, file_path=file_path, n_value=n_value)
            master_branch = None
            while True:
                try:
                    update = next(gen)
                    yield serialize_data("progress", update)
                except StopIteration as e:
                    master_branch = e.value
                    break
            
            if master_branch:
                StorageManager.save_document_tree(
                    document_id=document_id,
                    tree_data=serialize_branch(master_branch),
                    file_name=raw_filename,
                    n_value=n_value
                )

            yield serialize_data("result", {"document_id": document_id, "message": "Ingested successfully."})
        except Exception as e:
            # Only clean up the file if ingestion completely failed
            if os.path.exists(file_path):
                os.remove(file_path)
            raise e

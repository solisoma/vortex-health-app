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
        
        # Ensure storage directory exists
        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(os.path.dirname(current_dir))
        storage_dir = os.path.join(backend_dir, "storage")
        os.makedirs(storage_dir, exist_ok=True)
        
        raw_filename = file.filename or ""
        filename = os.path.basename(raw_filename)
        if not filename:
            import time
            filename = f"upload_{int(time.time())}.dat"
            
        perm_path = os.path.join(storage_dir, filename)
        
        with open(perm_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        try:
            from pipeline.utils.storage.storage_manager import StorageManager
            from pipeline.utils.core.helper_fns import serialize_branch
            
            # Run the ingestion pipeline as a generator
            gen = Ingestor.process_file(document_id=document_id, file_path=perm_path)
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
                    file_name=filename,
                    file_path=perm_path
                )

            yield serialize_data("result", {"document_id": document_id, "message": "Ingested successfully."})
        except Exception as e:
            if os.path.exists(perm_path):
                os.remove(perm_path)
            yield serialize_data("error", {"message": str(e)})

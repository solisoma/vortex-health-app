from sqlalchemy.orm import Session
from db.models import DocumentTree

class DocumentService:
    @staticmethod
    def list_documents(db: Session):
        return db.query(DocumentTree).order_by(DocumentTree.created_at.desc()).all()

    @staticmethod
    def ingest_document(document_id: str, file_path: str):
        from pipeline.ingestor import Ingestor
        Ingestor.process_file(document_id=document_id, file_path=file_path)
        return {"document_id": document_id, "message": "Ingested successfully."}

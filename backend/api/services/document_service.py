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

        # Count pages from tree leaf nodes
        pages = set()
        def collect_pages(node: dict):
            page = node.get("page_number")
            if page:
                pages.add(page)
            for child in node.get("children", []):
                collect_pages(child)

        if isinstance(tree.tree_data, dict):
            collect_pages(tree.tree_data)

        return {
            "document_id": tree.document_id,
            "file_name": tree.file_name,
            "created_at": tree.created_at,
            "n_value": tree.n_value,
            "estimated_pages": max(pages) if pages else 1,
        }

    @staticmethod
    def get_document_text(db: Session, document_id: str, page: int = None):
        """Extract text from RAPTOR tree leaf nodes, optionally filtered to a specific page."""
        tree = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
        if not tree:
            return None

        texts = []

        def collect_leaves(node: dict):
            children = node.get("children", [])
            if not children and node.get("content"):
                node_page = node.get("page_number")
                if page is None or node_page is None or node_page == page:
                    texts.append(node["content"])
            for child in children:
                collect_leaves(child)

        if isinstance(tree.tree_data, dict):
            collect_leaves(tree.tree_data)

        return "\n\n".join(texts) if texts else ""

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
    def ingest_document(document_id: str, n_value: int, file: UploadFile, cancel_event=None):
        from pipeline.ingestor import Ingestor
        from core.utils import serialize_data
        from pipeline.utils.storage.storage_manager import StorageManager
        from pipeline.utils.core.helper_fns import serialize_branch

        current_dir = os.path.dirname(os.path.abspath(__file__))
        backend_dir = os.path.dirname(os.path.dirname(current_dir))
        upload_dir = os.path.join(backend_dir, "uploads")

        if not os.path.exists(upload_dir):
            os.makedirs(upload_dir, exist_ok=True)

        raw_filename = file.filename or ""
        _, ext = os.path.splitext(raw_filename)
        if not ext:
            ext = ".dat"

        stored_filename = f"{document_id}{ext}"
        file_path = os.path.join(upload_dir, stored_filename)

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        try:
            gen = Ingestor.process_file(document_id=document_id, file_path=file_path, n_value=n_value, cancel_event=cancel_event)
            master_branch = None
            while True:
                try:
                    update = next(gen)
                    if update == "cancelled":
                        if os.path.exists(file_path):
                            os.remove(file_path)
                        yield serialize_data("cancelled", {"document_id": document_id, "message": "Upload cancelled."})
                        return
                    yield serialize_data("progress", update)
                except StopIteration as e:
                    master_branch = e.value
                    break

            if master_branch and not (cancel_event and cancel_event.is_set()):
                StorageManager.save_document_tree(
                    document_id=document_id,
                    tree_data=serialize_branch(master_branch),
                    file_name=raw_filename,
                    n_value=n_value
                )
            elif master_branch and cancel_event and cancel_event.is_set():
                if os.path.exists(file_path):
                    os.remove(file_path)
                yield serialize_data("cancelled", {"document_id": document_id, "message": "Upload cancelled."})
                return

            yield serialize_data("result", {"document_id": document_id, "message": "Ingested successfully."})
        except Exception as e:
            if os.path.exists(file_path):
                os.remove(file_path)
            raise e

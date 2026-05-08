from typing import Optional
from db.session import SessionLocal, init_db
from db.models import DocumentTree, IngestionCheckpoint

# Initialize tables on first import
init_db()

class StorageManager:
    """Handles all database persistence for the ingestion pipeline."""

    @staticmethod
    def save_checkpoint(document_id: str, state_data: dict, suffix: str = ""):
        """Persist ingestion state to the database."""
        db = SessionLocal()
        try:
            checkpoint = db.query(IngestionCheckpoint).filter(
                IngestionCheckpoint.document_id == document_id,
                IngestionCheckpoint.checkpoint_suffix == suffix
            ).first()

            if checkpoint:
                checkpoint.state_data = state_data
            else:
                checkpoint = IngestionCheckpoint(
                    document_id=document_id,
                    checkpoint_suffix=suffix,
                    state_data=state_data
                )
                db.add(checkpoint)
            
            db.commit()
        finally:
            db.close()

    @staticmethod
    def load_checkpoint(document_id: str, suffix: str = "") -> Optional[dict]:
        """Retrieve ingestion state from the database."""
        db = SessionLocal()
        try:
            checkpoint = db.query(IngestionCheckpoint).filter(
                IngestionCheckpoint.document_id == document_id,
                IngestionCheckpoint.checkpoint_suffix == suffix
            ).first()
            return checkpoint.state_data if checkpoint else None
        finally:
            db.close()

    @staticmethod
    def delete_checkpoint(document_id: str, suffix: str = ""):
        """Remove checkpoint after successful ingestion."""
        db = SessionLocal()
        try:
            db.query(IngestionCheckpoint).filter(
                IngestionCheckpoint.document_id == document_id,
                IngestionCheckpoint.checkpoint_suffix == suffix
            ).delete()
            db.commit()
        finally:
            db.close()

    @staticmethod
    def save_document_tree(document_id: str, tree_data: dict, file_name: Optional[str] = None, file_path: Optional[str] = None, n_value: int = 5):
        """Persist the final structured tree to the database."""
        db = SessionLocal()
        try:
            tree = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
            if tree:
                tree.tree_data = tree_data
                tree.n_value = n_value
                if file_name: tree.file_name = file_name
                if file_path: tree.file_path = file_path
            else:
                tree = DocumentTree(
                    document_id=document_id,
                    file_name=file_name,
                    file_path=file_path,
                    tree_data=tree_data,
                    n_value=n_value
                )
                db.add(tree)
            db.commit()
            print(f"Final document tree for '{document_id}' persisted to database.")
        finally:
            db.close()

    @staticmethod
    def load_document_tree(document_id: str) -> Optional[dict]:
        """Retrieve the final structured tree from the database."""
        db = SessionLocal()
        try:
            tree = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
            return tree.tree_data if tree else None
        finally:
            db.close()

    @staticmethod
    def load_document_tree_with_n(document_id: str) -> Optional[tuple[dict, int]]:
        """Retrieve the final structured tree and its N value from the database."""
        db = SessionLocal()
        try:
            tree = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
            return (tree.tree_data, getattr(tree, 'n_value', 5)) if tree else None
        finally:
            db.close()

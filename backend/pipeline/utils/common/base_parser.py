import json
import os
from typing import List, Optional
from ...ingestion_models import Branch
from ...tree_builder import TreeBuilder
from ..helper_fns import serialize_branch

class BaseStatefulParser:
    """Base class for parsers that maintain state and checkpoints during processing."""
    
    def __init__(self, document_id: str, file_path: str, checkpoint_suffix: str = ""):
        self.document_id = document_id
        self.file_path = file_path
        self.tree_builder = TreeBuilder(document_id=document_id)
        # Use a custom suffix if provided, otherwise default to a standard checkpoint file
        self._checkpoint_path = f"{document_id}{checkpoint_suffix}_checkpoint.json"

    def _save_checkpoint(self, completed_pages: int, branches: List[Branch], last_header: str):
        """Persist parsed branches after each page so we can resume on crash."""
        data = {
            "completed_pages": completed_pages,
            "last_header": last_header,
            "branches": [serialize_branch(b) for b in branches],
        }
        with open(self._checkpoint_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    def _load_checkpoint(self) -> Optional[dict]:
        """Return checkpoint data if a previous run was interrupted, else None."""
        if os.path.exists(self._checkpoint_path):
            with open(self._checkpoint_path, "r", encoding="utf-8") as f:
                return json.load(f)
        return None

    def _clear_checkpoint(self):
        """Remove the checkpoint file after successful completion."""
        if os.path.exists(self._checkpoint_path):
            os.remove(self._checkpoint_path)

    def _get_last_leaf_node(self, node: Branch) -> Branch:
        """Helper function to find the very last active section on a page/segment."""
        if not node.children:
            return node
        return self._get_last_leaf_node(node.children[-1])

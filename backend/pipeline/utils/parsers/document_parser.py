import math
from typing import List, Optional, Callable, Generator
from pipeline.utils.common.base_parser import BaseStatefulParser
from pipeline.ingestion_models import Branch
from pipeline.utils.core.helper_fns import deserialize_branch

class StatefulDocumentParser(BaseStatefulParser):
    """Parses a document logically chunk-by-chunk with stateful checkpointing."""

    def __init__(self, document_id: str, file_path: str, cancel_event=None):
        super().__init__(document_id, file_path, cancel_event=cancel_event)

    def process_document_statefully(self, extractor_func: Callable[[str], List[str]], n_value: Optional[int] = None) -> Generator[str, None, Branch]:
        """Main loop for stateful document parsing with progress streaming."""
        yield "Extracting text from document..."
        pages = extractor_func(self.file_path)
        total_pages = len(pages)

        master_document_branch = Branch(
            header=f"Document: {self.document_id}",
            summary="",
            content=None,
            children=[],
            page_number=1,
            document_id=self.document_id
        )

        checkpoint = self._load_checkpoint()
        if checkpoint:
            resume_from = checkpoint["completed_pages"]
            current_active_header = checkpoint["last_header"]
            restored = [deserialize_branch(b) for b in checkpoint["branches"]]
            master_document_branch.children.extend(restored)
            yield f"Resuming ingestion from page {resume_from + 1}..."
        else:
            resume_from = 0
            current_active_header = "Introduction"

        for page_num, page_text in enumerate(pages, start=1):
            if page_num <= resume_from:
                continue

            if self._cancel_event.is_set():
                yield "cancelled"
                self._clear_checkpoint()
                return

            yield f"Parsing segment {page_num} of {total_pages}..."
            page_branches = self.tree_builder.build_branch_recursive(
                text=page_text,
                current_page=page_num,
                previous_context=current_active_header
            )
            master_document_branch.children.extend(page_branches)
            last_leaf = self._get_last_leaf_node(page_branches[-1]) if page_branches else None
            if last_leaf:
                current_active_header = last_leaf.header

            self._save_checkpoint(
                completed_pages=page_num,
                branches=master_document_branch.children,
                last_header=current_active_header
            )

        if self._cancel_event.is_set():
            yield "cancelled"
            self._clear_checkpoint()
            return

        yield "Generating segment summaries..."
        self.tree_builder.summarize_tree_recursive(master_document_branch)

        if self._cancel_event.is_set():
            yield "cancelled"
            self._clear_checkpoint()
            return

        if n_value is not None:
            N = n_value
            yield f"Clustering knowledge tree (N={N})..."
        else:
            N = max(3, min(8, math.ceil(total_pages / 10)))
            yield f"Auto-tuning knowledge hierarchy (N={N})..."

        self.tree_builder.cluster_tree_recursive(master_document_branch, N=N)

        yield "Finalizing ingestion..."
        self._clear_checkpoint()
        return master_document_branch

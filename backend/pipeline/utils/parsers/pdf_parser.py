import math
from typing import List, Optional
from pipeline.utils.common.base_parser import BaseStatefulParser
from pipeline.ingestion_models import Branch
from pipeline.utils.core.helper_fns import deserialize_branch

class StatefulPDFParser(BaseStatefulParser):
    """Parses a PDF page-by-page with stateful checkpointing."""
    
    def __init__(self, document_id: str, file_path: str):
        super().__init__(document_id, file_path)

    def _extract_pages_from_pdf(self) -> List[str]:
        """Extract text page-by-page using pypdf."""
        import pypdf
        pages = []
        try:
            with open(self.file_path, 'rb') as file:
                reader = pypdf.PdfReader(file)
                for page in reader.pages:
                    text = page.extract_text()
                    if text:
                        pages.append(text)
        except Exception as e:
            print(f"Error reading PDF {self.file_path}: {e}")
        return pages

    def process_pdf_statefully(self, n_value: Optional[int] = None) -> Branch:
        """Main loop for stateful PDF parsing."""
        pages = self._extract_pages_from_pdf()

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
            print(f"Resuming from checkpoint at page {resume_from + 1} ({resume_from} pages parsed).")
        else:
            resume_from = 0
            current_active_header = "Introduction"

        for page_num, page_text in enumerate(pages, start=1):
            if page_num <= resume_from:
                continue

            print(f"Processing Page {page_num}/{len(pages)}...")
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

        print("Document fully parsed. Rolling up summaries...")
        self.tree_builder.summarize_tree_recursive(master_document_branch)

        if n_value is not None:
            N = n_value
            print(f"Clustering tree (N={N} — provided via parameter)...")
        else:
            N = max(3, min(8, math.ceil(len(pages) / 10)))
            print(f"Clustering tree (N={N} — auto-tuned for {len(pages)}-page document)...")
        
        self.tree_builder.cluster_tree_recursive(master_document_branch, N=N)

        self._clear_checkpoint()
        return master_document_branch

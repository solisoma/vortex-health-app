import os
from typing import List
from .ingestion_models import Branch
from .tree_builder import TreeBuilder

class StatefulPDFParser:
    def __init__(self, document_id: str, file_path: str):
        self.document_id = document_id
        self.file_path = file_path
        self.tree_builder = TreeBuilder(document_id=document_id)
        
    def _extract_pages_from_pdf(self) -> List[str]:
        """
        Extract text strictly page-by-page using pypdf.
        Returns a list of strings, where index 0 is Page 1.
        """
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

    def process_pdf_statefully(self) -> Branch:
        """
        Reads a PDF page by page, passing the 'state' from the previous page
        so the LLM knows if a section is continuing across a page break.
        """
        pages = self._extract_pages_from_pdf()
        master_document_branch = Branch(
            header=f"Document: {self.document_id}",
            summary="",
            content=None,
            children=[],
            page_number=1,
            document_id=self.document_id
        )

        current_active_header = "Introduction"  # Placeholder

        for page_num, page_text in enumerate(pages, start=1):
            print(f"Processing Page {page_num}...")
            page_branches = self.tree_builder.build_branch_recursive(
                text=page_text,
                current_page=page_num,
                previous_context=current_active_header
            )
            master_document_branch.children.extend(page_branches)
            last_leaf = self._get_last_leaf_node(page_branches[-1])
            if last_leaf:
                current_active_header = last_leaf.header
                
        print("Document fully parsed. Rolling up summaries...")
        self.tree_builder.summarize_tree_recursive(master_document_branch)

        print("Clustering tree (max 5 children per node)...")
        self.tree_builder.cluster_tree_recursive(master_document_branch, N=5)

        return master_document_branch

    def _get_last_leaf_node(self, node: Branch) -> Branch:
        """Helper function to find the very last active section on a page."""
        if not node.children:
            return node
        return self._get_last_leaf_node(node.children[-1])

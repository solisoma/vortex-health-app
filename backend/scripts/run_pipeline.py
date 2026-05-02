import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pipeline.ingestor import Ingestor
from pipeline.ingestion_models import Branch

def print_tree(node: Branch, level: int = 0):
    """Recursively prints the branch tree with indentation for visibility."""
    indent = "  " * level
    print(f"{indent}■ [{node.header}] (Page {node.page_number})")
    
    if node.summary:
        print(f"{indent}  Summary: {node.summary}")
        
    for child in node.children:
        print_tree(child, level + 1)

def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/run_pipeline.py <path_to_file>")
        sys.exit(1)
        
    file_path = sys.argv[1]
    print(f"Starting pipeline on: {file_path}")
    
    # Use the filename as the document_id
    document_id = os.path.basename(file_path).split('.')[0]
    
    # The Ingestor now handles all routing logic based on file extension
    root_branch = Ingestor.process_file(document_id, file_path)
    
    # Write the final structured tree to a file
    print("\n" + "="*50)
    print("FINAL DOCUMENT TREE WRITTEN TO output.json")
    print("="*50)
    
    # Create a clean dictionary without the circular 'parent' reference
    def branch_to_dict(node):
        return {
            "header": node.header,
            "summary": node.summary,
            "content": node.content,
            "page_number": node.page_number,
            "document_id": node.document_id,
            "metadata": node.metadata,
            "children": [branch_to_dict(c) for c in node.children] if node.children else []
        }
        
    import json
    from pipeline.utils.storage.storage_manager import StorageManager
    
    final_tree_dict = branch_to_dict(root_branch)
    
    # Save to Database
    StorageManager.save_document_tree(document_id, final_tree_dict, file_name=os.path.basename(file_path), n_value=5)
    
    # Save to JSON File
    with open("output.json", "w", encoding="utf-8") as f:
        json.dump(final_tree_dict, f, indent=2)

if __name__ == "__main__":
    main()

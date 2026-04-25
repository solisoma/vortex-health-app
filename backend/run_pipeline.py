import sys
from pipeline.document_processor import StatefulPDFParser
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
        print("Usage: python run_pipeline.py <path_to_pdf>")
        sys.exit(1)
        
    pdf_path = sys.argv[1]
    print(f"Starting pipeline on: {pdf_path}")
    
    # Initialize the parser
    parser = StatefulPDFParser(document_id="test_doc_01", file_path=pdf_path)
    
    # Run the entire top-down chunking and bottom-up summarization
    root_branch = parser.process_pdf_statefully()
    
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
            "children": [branch_to_dict(c) for c in node.children] if node.children else []
        }
        
    import json
    with open("output.json", "w", encoding="utf-8") as f:
        json.dump(branch_to_dict(root_branch), f, indent=2)

if __name__ == "__main__":
    main()

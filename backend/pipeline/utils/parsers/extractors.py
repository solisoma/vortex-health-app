from typing import List

def extract_pdf_pages(file_path: str) -> List[str]:
    """Extract text page-by-page using pypdf."""
    import pypdf
    pages = []
    try:
        with open(file_path, 'rb') as file:
            reader = pypdf.PdfReader(file)
            for page in reader.pages:
                text = page.extract_text()
                if text:
                    pages.append(text)
    except Exception as e:
        print(f"Error reading PDF {file_path}: {e}")
    return pages

def extract_docx_pages(file_path: str) -> List[str]:
    """Extract text from a DOCX file and chunk it logically."""
    import docx
    pages = []
    try:
        doc = docx.Document(file_path)
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        
        # Group every 15 paragraphs into a logical "page" chunk
        chunk_size = 15
        for i in range(0, len(paragraphs), chunk_size):
            chunk = "\n\n".join(paragraphs[i:i + chunk_size])
            if chunk:
                pages.append(chunk)
                
    except Exception as e:
        print(f"Error reading DOCX {file_path}: {e}")
    return pages

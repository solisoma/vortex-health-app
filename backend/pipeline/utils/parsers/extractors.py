from typing import List
from pipeline.utils.core.vision_helper import VisionHelper

def extract_pdf_pages(file_path: str) -> List[str]:
    """Extract text page-by-page using pypdf."""
    import pypdf
    pages = []
    try:
        with open(file_path, 'rb') as file:
            reader = pypdf.PdfReader(file)
            for page_num, page in enumerate(reader.pages, start=1):
                text = page.extract_text() or ""
                
                # Check for images on this page
                image_contents = []
                for image_file_object in page.images:
                    print(f"  [PDF Extractor] Processing image '{image_file_object.name}' on page {page_num}...")
                    img_text = VisionHelper.extract_image_content(image_file_object.data)
                    if img_text:
                        image_contents.append(f"--- Diagram/Image Detail from this page ---\n{img_text}\n-------------------------------------------")
                
                # Append any extracted image content to the page text
                if image_contents:
                    text += "\n\n" + "\n\n".join(image_contents)
                    
                if text.strip():
                    pages.append(text.strip())
    except Exception as e:
        print(f"Error reading PDF {file_path}: {e}")
    return pages

def extract_docx_pages(file_path: str) -> List[str]:
    """Extract text from a DOCX file and chunk it logically."""
    import docx
    pages = []
    try:
        doc = docx.Document(file_path)
        
        # We will extract all inline shapes (images) from the document first.
        # Since python-docx makes it hard to map images to specific paragraphs easily without raw XML parsing,
        # we will extract them and append them logically.
        image_contents = []
        for rel in doc.part.rels.values():
            if "image" in rel.target_ref:
                print(f"  [DOCX Extractor] Processing image '{rel.target_ref}'...")
                img_bytes = rel.target_part.blob
                img_text = VisionHelper.extract_image_content(img_bytes)
                if img_text:
                    image_contents.append(f"--- Diagram/Image Detail from this section ---\n{img_text}\n----------------------------------------------")
                    
        paragraphs = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
        
        # Group every 15 paragraphs into a logical "page" chunk
        chunk_size = 15
        for i in range(0, len(paragraphs), chunk_size):
            chunk_text = "\n\n".join(paragraphs[i:i + chunk_size])
            
            # For simplicity, if we found images, append them to the first chunk.
            # In a highly complex document, you might want to distribute them evenly.
            if i == 0 and image_contents:
                chunk_text += "\n\n" + "\n\n".join(image_contents)
                
            if chunk_text.strip():
                pages.append(chunk_text.strip())
                
    except Exception as e:
        print(f"Error reading DOCX {file_path}: {e}")
    return pages

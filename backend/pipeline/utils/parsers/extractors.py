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
    import xml.etree.ElementTree as ET
    pages = []
    try:
        doc = docx.Document(file_path)
        paragraphs_text = []
        for paragraph in doc.paragraphs:
            p_text = paragraph.text.strip()
            img_texts = []
            for run in paragraph.runs:
                if 'pic:pic' in run.element.xml:
                    try:
                        root = ET.fromstring(run.element.xml)
                        for blip in root.iter('{http://schemas.openxmlformats.org/drawingml/2006/main}blip'):
                            embed_id = blip.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
                            if embed_id:
                                part = paragraph.part.related_parts[embed_id]
                                img_bytes = part.blob
                                print(f"  [DOCX Extractor] Processing inline image...")
                                img_text = VisionHelper.extract_image_content(img_bytes)
                                if img_text:
                                    img_texts.append(f"--- Diagram/Image Detail ---\n{img_text}\n----------------------------")
                    except Exception as img_e:
                        print(f"  [DOCX Extractor] Error processing inline image: {img_e}")
            if img_texts:
                p_text += "\n\n" + "\n\n".join(img_texts)
            if p_text.strip():
                paragraphs_text.append(p_text.strip())
        chunk_size = 15
        for i in range(0, len(paragraphs_text), chunk_size):
            chunk_text = "\n\n".join(paragraphs_text[i:i + chunk_size])
            if chunk_text.strip():
                pages.append(chunk_text.strip())
                
    except Exception as e:
        print(f"Error reading DOCX {file_path}: {e}")
    return pages

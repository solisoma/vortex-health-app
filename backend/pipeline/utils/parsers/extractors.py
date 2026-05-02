from typing import List
from concurrent.futures import ThreadPoolExecutor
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
                if page.images:
                    print(f"  [PDF Extractor] Found {len(page.images)} images on page {page_num}. Processing in parallel...")
                    
                    def process_img(img_obj):
                        print(f"    - Analyzing image '{img_obj.name}'...")
                        img_text = VisionHelper.extract_image_content(img_obj.data)
                        if img_text:
                            return f"--- Diagram/Image Detail from this page ---\n{img_text}\n-------------------------------------------"
                        return None

                    with ThreadPoolExecutor(max_workers=min(len(page.images), 10)) as executor:
                        results = list(executor.map(process_img, page.images))
                    
                    image_contents = [r for r in results if r]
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
            
            # Identify images in this paragraph's runs
            img_blobs = []
            for run in paragraph.runs:
                if 'pic:pic' in run.element.xml:
                    try:
                        root = ET.fromstring(run.element.xml)
                        for blip in root.iter('{http://schemas.openxmlformats.org/drawingml/2006/main}blip'):
                            embed_id = blip.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
                            if embed_id:
                                part = paragraph.part.related_parts[embed_id]
                                img_blobs.append(part.blob)
                    except Exception as img_e:
                        print(f"  [DOCX Extractor] Error identifying inline image: {img_e}")

            # Process images for this paragraph in parallel
            if img_blobs:
                print(f"  [DOCX Extractor] Found {len(img_blobs)} inline images. Processing in parallel...")
                with ThreadPoolExecutor(max_workers=min(len(img_blobs), 5)) as executor:
                    # Map vision helper to blobs
                    results = list(executor.map(VisionHelper.extract_image_content, img_blobs))
                
                img_texts = [
                    f"--- Diagram/Image Detail ---\n{res}\n----------------------------"
                    for res in results if res
                ]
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

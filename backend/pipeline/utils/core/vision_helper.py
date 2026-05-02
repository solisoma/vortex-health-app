import base64
import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv(override=True)

class VisionHelper:
    """Helper class to interact with a Vision LLM for extracting text/descriptions from images."""
    
    @staticmethod
    def extract_image_content(image_bytes: bytes) -> str:
        """
        Sends image bytes to the Vision LLM (e.g. Gemini) and returns the summarized or exact content.
        """
        try:
            client = OpenAI(
                api_key=os.getenv("LLM_API_KEY"),
                base_url=os.getenv("LLM_BASE_URL") if os.getenv("LLM_BASE_URL") else None
            )
            
            base64_image = base64.b64encode(image_bytes).decode("utf-8")
            model_name = os.getenv("TREE_BUILDER_MODEL", "google/gemini-1.5-pro")
            
            prompt = (
                "Analyze this image. If it is a diagram, chart, graph, or infographic, provide a detailed summary of its content and data. "
                "If it is a photograph of text or a document, extract the exact actual content. "
                "Return ONLY the extracted text or summary."
            )
            
            response = client.chat.completions.create(
                model=model_name,
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"}}
                        ]
                    }
                ],
                max_tokens=4096
            )
            
            result = response.choices[0].message.content
            return result.strip() if result else ""
            
        except Exception as e:
            print(f"  [VisionHelper] Failed to extract image content: {e}")
            return ""

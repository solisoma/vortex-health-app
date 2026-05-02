import os
import json
from typing import List, Optional, Generator
from dotenv import load_dotenv
from openai import OpenAI

from core.query_models import DiagnosisResponse
from core.utils import get_json_schema_for_model, serialize_data, tool_definition
from retrieval.retriever import DocumentRetriever

load_dotenv(override=True)

class Diagnoser:
    """
    Agentic Diagnostic Assistant.
    Reasoning loop: Analyzes symptoms -> Searches documents for evidence -> Synthesizes diagnosis.
    """

    def __init__(self):
        self.model = os.getenv("RETRIEVAL_MODEL")
        self.client = OpenAI(
            api_key=os.getenv("LLM_API_KEY"),
            base_url=os.getenv("LLM_BASE_URL") or None,
        )
        self.final_result = None

    @tool_definition("Searches the medical document library for clinical guidelines or patient-specific history.")
    def search_library(self, sub_query: str, document_ids: List[str]) -> str:
        """
        sub_query: Specific clinical question or term to search for.
        document_ids: The IDs of the documents to search in.
        """
        print(f"  [Diagnoser Action] Searching library for: '{sub_query}'")
        retriever = DocumentRetriever(document_id=document_ids)
        # We use the internal search to get a clean string of context
        return retriever.search_library(sub_query)

    def diagnose_stream(
        self,
        patient_name: str,
        symptoms: str,
        image_base64: Optional[str] = None,
        document_ids: Optional[List[str]] = None
    ) -> Generator[str, None, None]:
        """
        Agentic diagnostic loop. Yields SSE events.
        """
        yield serialize_data("thought", f"Analyzing symptoms for patient: {patient_name}...")

        messages = [
            {
                "role": "system", 
                "content": (
                    "You are a clinical decision-support Agent specializing in longitudinal patient analysis. "
                    "Analyze current symptoms and provide a structured DiagnosisResponse. "
                    "\n\nCONTEXTUAL AWARENESS:\n"
                    "1. The documents provided are likely the PATIENT'S PREVIOUS MEDICAL RECORDS, RESEARCH PAPERS or CLINICAL GUIDELINES.\n"
                    "2. Use 'search_library' to find historical patterns, previous lab results, or past treatments.\n"
                    "3. Compare current symptoms to historical data to identify recurring conditions.\n"
                    "4. Justify your diagnosis with evidence from these specific records if available."
                )
            },
            {"role": "user", "content": f"Patient: {patient_name}\nSymptoms: {symptoms}"}
        ]

        # If an image is provided, we add it to the first message
        if image_base64:
            messages[1]["content"] = [
                {"type": "text", "text": messages[1]["content"]},
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}}
            ]

        tools = [self.search_library.tool_spec]

        for step in range(3): # Limit steps for diagnosis speed
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                tools=tools,
                tool_choice="auto" if document_ids else "none"
            )
            
            msg = response.choices[0].message
            messages.append(msg)

            if not msg.tool_calls:
                break
            
            for tc in msg.tool_calls:
                args = json.loads(tc.function.arguments)
                sq = args.get("sub_query")
                
                yield serialize_data("action", f"Consulting medical records for: '{sq}'...")
                
                # We call the search library tool
                context = self.search_library(sq, document_ids or [])
                messages.append({
                    "role": "tool",
                    "tool_call_id": tc.id,
                    "name": "search_library",
                    "content": context
                })

        yield serialize_data("thought", "Synthesizing clinical assessment...")
        
        final_response = self.client.chat.completions.create(
            model=self.model,
            messages=messages + [{"role": "system", "content": "Generate final DiagnosisResponse JSON."}],
            response_format=get_json_schema_for_model(DiagnosisResponse, strict=False),
            temperature=0
        )

        raw = final_response.choices[0].message.content
        try:
            data = json.loads(raw) if isinstance(raw, str) else raw
            result = DiagnosisResponse(**data)
            self.final_result = result.model_dump()
            yield serialize_data("result", result, is_dict=True)
        except Exception:
            # Simple fallback if parsing fails
            fallback = DiagnosisResponse(
                possible_conditions=[],
                severity="MODERATE",
                severity_action="Consult a clinician",
                severity_note="Could not parse detailed diagnosis.",
                recommendations=[]
            )
            self.final_result = fallback.model_dump()
            yield serialize_data("result", fallback, is_dict=True)

import os
import json
from typing import List, Optional, Generator
from dotenv import load_dotenv
from openai import OpenAI

from core.query_models import DiagnosisResponse
from core.utils import get_json_schema_for_model, serialize_data, tool_definition
from retrieval.retriever import DocumentRetriever

load_dotenv(override=True)


_SYSTEM_WITH_DOCUMENTS = (
    "You are a clinical decision-support agent specializing in longitudinal patient analysis. "
    "Analyze current symptoms and prepare a structured DiagnosisResponse. "
    "\n\nWhen documents are attached:\n"
    "1. They may be prior medical records, research, or clinical guidelines.\n"
    "2. Use 'search_library' to find historical patterns, labs, or past treatments.\n"
    "3. Compare current symptoms to that evidence when it helps.\n"
    "4. Justify conclusions with record-specific evidence when available."
)


_SYSTEM_WITHOUT_DOCUMENTS = (
    "You are a clinical decision-support assistant for clinicians. "
    "No documents or longitudinal records are attached for this encounter. "
    "Base your reasoning only on the symptom description (and image if provided). "
    "Do not ask the user to upload records or delay with preambles—downstream output must be a full "
    "DiagnosisResponse. Note limitations of a cross-sectional view in severity_note or context_note fields."
)


def _messages_for_diagnosis_json(messages: list) -> list:
    """Keep system + user and only tool-calling turns; drop long prose-only assistant replies."""
    if len(messages) < 2:
        return list(messages)
    out = [messages[0], messages[1]]
    for item in messages[2:]:
        if isinstance(item, dict):
            if item.get("role") == "tool":
                out.append(item)
            continue
        role = getattr(item, "role", None)
        tool_calls = getattr(item, "tool_calls", None)
        if role == "assistant" and tool_calls:
            out.append(item)
        elif role == "tool":
            out.append(item)
    return out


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

        has_docs = bool(document_ids)
        system_text = _SYSTEM_WITH_DOCUMENTS if has_docs else _SYSTEM_WITHOUT_DOCUMENTS
        messages = [
            {"role": "system", "content": system_text},
            {"role": "user", "content": f"Patient: {patient_name}\nSymptoms: {symptoms}"},
        ]

        # If an image is provided, we add it to the first message
        if image_base64:
            messages[1]["content"] = [
                {"type": "text", "text": messages[1]["content"]},
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"}},
            ]

        tools = [self.search_library.tool_spec]

        if has_docs:
            for _step in range(3):  # Limit steps for diagnosis speed
                response = self.client.chat.completions.create(
                    model=self.model,
                    messages=messages,
                    tools=tools,
                    tool_choice="auto",
                )

                msg = response.choices[0].message
                messages.append(msg)

                if not msg.tool_calls:
                    break

                for tc in msg.tool_calls:
                    args = json.loads(tc.function.arguments)
                    sq = args.get("sub_query")

                    yield serialize_data("action", f"Consulting medical records for: '{sq}'...")

                    context = self.search_library(sq, document_ids or [])
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tc.id,
                        "name": "search_library",
                        "content": context,
                    })

        yield serialize_data("thought", "Synthesizing clinical assessment...")

        json_messages = _messages_for_diagnosis_json(messages) + [
            {
                "role": "system",
                "content": (
                    "Generate the final DiagnosisResponse as JSON matching the schema. "
                    "Be concise in free-text fields inside the JSON."
                ),
            },
        ]
        final_response = self.client.chat.completions.create(
            model=self.model,
            messages=json_messages,
            response_format=get_json_schema_for_model(DiagnosisResponse, strict=False),
            temperature=0,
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

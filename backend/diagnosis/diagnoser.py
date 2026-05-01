import json
import os
from typing import List, Optional

from dotenv import load_dotenv
from openai import OpenAI

from core.query_models import DiagnosisResponse
from core.utils import get_json_schema_for_model

load_dotenv(override=True)


class Diagnoser:
    """
    Generates a structured DiagnosisResponse from patient symptoms.
    Optionally enriches context by searching the RAPTOR document tree first.
    Supports text symptoms and/or an image (base64-encoded).
    """

    def __init__(self):
        self.model = os.getenv("RETRIEVAL_MODEL")
        self.client = OpenAI(
            api_key=os.getenv("LLM_API_KEY"),
            base_url=os.getenv("LLM_BASE_URL") or None,
        )

    def _build_user_content(
        self,
        symptoms: str,
        image_base64: Optional[str],
        doc_context: Optional[str],
    ) -> list:
        """
        Builds the user message content list for the LLM call.
        """
        parts = []
        body = f"Patient symptoms / presentation:\n{symptoms}"
        if doc_context:
            body += f"\n\n---\nRelevant medical reference context (from uploaded documents):\n{doc_context}"

        parts.append({"type": "text", "text": body})

        if image_base64:
            parts.append({
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{image_base64}"},
            })

        return parts

    def diagnose(
        self,
        symptoms: str,
        image_base64: Optional[str] = None,
        document_ids: Optional[List[str]] = None,
    ) -> DiagnosisResponse:
        """
        Main entry point.
        """
        doc_context: Optional[str] = None

        # ── Step 1: retrieve document context if requested ─────────────────────
        if document_ids:
            try:
                from retrieval.retriever import DocumentRetriever
                print(f"[Diagnoser] Searching {len(document_ids)} document(s) for context...")
                retriever = DocumentRetriever(document_id=document_ids)
                research = retriever.query(symptoms)
                doc_context = research.narrative_summary
            except Exception as e:
                print(f"[Diagnoser] Document retrieval failed (continuing without): {e}")

        # ── Step 2: build prompt ───────────────────────────────────────────────
        system_prompt = (
            "You are a clinical decision-support AI assisting doctors in resource-limited settings. "
            "Based on the patient presentation provided, generate a structured differential diagnosis. "
            "Be concise, clinically grounded, and practical. "
            "Do NOT ask for more information — work with what is given. "
            "If an image is provided, incorporate visible clinical signs into your assessment. "
            "If reference document context is provided, use it to inform your recommendations."
        )

        user_content = self._build_user_content(symptoms, image_base64, doc_context)

        # ── Step 3: call LLM ───────────────────────────────────────────────────
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content},
            ],
            response_format=get_json_schema_for_model(DiagnosisResponse, strict=False),
            temperature=0,
        )

        raw = response.choices[0].message.content

        try:
            data = json.loads(raw) if isinstance(raw, str) else raw
            return DiagnosisResponse(**data)
        except Exception as e:
            print(f"[Diagnoser] Parse failed ({e}). Returning fallback.")
            return DiagnosisResponse(
                possible_conditions=[],
                severity="MODERATE",
                severity_action="Consult a clinician",
                severity_note="Diagnosis could not be fully parsed. Please retry.",
                recommendations=[],
            )

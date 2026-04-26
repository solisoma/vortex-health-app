from typing import List, Optional
from openrouter import OpenRouter
from .ingestion_models import Branch, SplitSectionList
import os
from utils import get_json_schema_for_model
from dotenv import load_dotenv

load_dotenv(override=True)

class TreeBuilder:
    def __init__(self, document_id: str):
        use_ollama = os.getenv("OLLAMA_ENABLED", "false").lower() == "true"

        self.document_id = document_id
        self.model = os.getenv("TREE_BUILDER_MODEL")
        if use_ollama:
            self.client = OpenRouter(
                base_url="http://localhost:11434/api",
                api_key="ollama",
            )
        else:
            self.client = OpenRouter(
                api_key=os.getenv("LLM_API_KEY"),
                base_url=os.getenv("LLM_BASE_URL") if os.getenv("LLM_BASE_URL") else None
            )
    
    def _ask_llm_to_split(self, text: str, previous_context: Optional[str] = None) -> List[dict]:
        """
        Pass the text to Gemma. Ask it to identify logical sub-sections.
        previous_context is used to tell Gemma if we are continuing a section from a previous page.
        Returns a list of dicts: [{"header": "...", "content": "..."}, ...]
        If the text is atomic (cannot be split), return an empty list [].
        """
        system_prompt = (
            "You are a medical text analyzer. If the provided text contains distinct logical sub-sections, "
            "split them and return a JSON object with a 'sections' array, providing a 'header' and 'content' for each section. "
            "We may provide the 'Previous context' from the prior page. Use it ONLY to title the first section if it is clearly a continuation of that previous topic. If the text introduces a new topic, ignore the previous context and create an appropriate new header. "
            "If it is a single atomic thought and cannot be split logically, return a JSON object with a single-element 'sections' array "
            "containing a 'header' summarizing it and the original 'content'.\n\n"
            "Example Output (Non-Atomic, multiple sections):\n"
            "{\n"
            '  "sections": [\n'
            '    {"header": "Patient History", "content": "The patient has a history of..."},\n'
            '    {"header": "Current Medications", "content": "Taking 50mg of..."}\n'
            "  ]\n"
            "}\n\n"
            "Example Output (Atomic, single unified section):\n"
            "{\n"
            '  "sections": [\n'
            '    {"header": "Surgical Procedure Details", "content": "The entire text here is a single logical flow about the surgery..."}\n'
            "  ]\n"
            "}"
        )
        user_prompt = ""
        if previous_context:
            user_prompt += f"Previous context (from previous page): {previous_context}\n\n"
        user_prompt += f"Text to analyze:\n{text}"

        try:
            response = self.client.chat.send(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                response_format=get_json_schema_for_model(SplitSectionList),
                temperature=0
            )
            data = response.choices[0].message.content
            if isinstance(data, str):
                import json
                data = json.loads(data)
            result = data.get("sections", [])
            return result
        except Exception as e:
            print(f"Error calling OpenRouter for split: {e}")
            return []

    def build_branch_recursive(self, text: str, current_page: int, previous_context: Optional[str] = None) -> List[Branch]:
        """
        Recursively splits text into semantic branches.
        Returns a LIST of branches — avoiding a dummy wrapper layer.
        - Atomic text (1 section) → returns [single leaf Branch]
        - Multiple sections → returns [branch_A, branch_B, ...] each of which
          may recursively have their own children.
        """
        sub_sections = self._ask_llm_to_split(text, previous_context)

        # ── Atomic / single section: return as a leaf ──
        if len(sub_sections) <= 1:
            header = sub_sections[0]["header"] if sub_sections else "Atomic Node"
            content = sub_sections[0]["content"] if sub_sections else text
            return [Branch(
                header=header,
                summary="",
                content=content,
                children=[],
                page_number=current_page,
                document_id=self.document_id
            )]

        # ── Multiple sections: recurse into each ──
        top_level_branches = []
        for section in sub_sections:
            sub_branches = self.build_branch_recursive(
                text=section["content"],
                current_page=current_page
            )

            if len(sub_branches) == 1:
                # Section didn't split further — it's a leaf, just set its header
                sub_branches[0].header = section["header"]
                top_level_branches.append(sub_branches[0])
            else:
                # Section split further — wrap its children under a named parent
                parent = Branch(
                    header=section["header"],
                    summary="",
                    content=None,
                    children=sub_branches,
                    page_number=current_page,
                    document_id=self.document_id
                )
                for child in sub_branches:
                    child.parent = parent
                top_level_branches.append(parent)

        return top_level_branches

    def _ask_llm_to_summarize(self, text: str) -> str:
        """
        Pass text to Gemma to generate a highly concise summary.
        """
        system_prompt = (
            "You are a highly concise summarization assistant. "
            "Write a 1-2 sentence summary of the text provided by the user. "
            "Respond directly with the summary, no introductory words."
        )
        try:
            response = self.client.chat.send(
                model=self.model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": text}
                ],
                temperature=0
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"Error calling OpenRouter for summary: {e}")
            return "Summary unavailable."

    def summarize_tree_recursive(self, node: Branch):
        """
        Recursively travels to the bottom of the tree, generates summaries for leaf nodes,
        and then rolls them up to generate parent summaries.
        """
        if not node.children:
            if node.content:
                node.summary = self._ask_llm_to_summarize(node.content)
            return
        
        for child in node.children:
            self.summarize_tree_recursive(child)
        combined_child_summaries = " ".join([child.summary for child in node.children])
        node.summary = self._ask_llm_to_summarize(combined_child_summaries)
    
    def process_document(self, raw_text: str, starting_page: int) -> Branch:
        """
        Executes the full RAPTOR pipeline on a piece of text.
        """
        print("1. Starting Top-Down Chunking...")
        root_node = self.build_branch_recursive(raw_text, starting_page)
        
        print("2. Starting Bottom-Up Summarization...")
        self.summarize_tree_recursive(root_node)
        
        print("3. Pipeline Complete!")
        return root_node

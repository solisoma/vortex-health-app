from typing import List, Optional
from openrouter import OpenRouter
from .ingestion_models import Branch, SplitSectionList
import os
from utils import get_json_schema_for_model
from dotenv import load_dotenv

load_dotenv(override=True)

class TreeBuilder:
    def __init__(self, document_id: str):
        self.document_id = document_id
        self.client = OpenRouter(
            api_key=os.getenv("OPENROUTER_API_KEY"),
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
                model="google/gemma-4-26b-a4b-it",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                response_format=get_json_schema_for_model(SplitSectionList),
                temperature=0
            )
            data = response.choices[0].message.content
            print("DATA", data)
            if isinstance(data, str):
                import json
                data = json.loads(data)
            result = data.get("sections", [])
            return result
        except Exception as e:
            print(f"Error calling OpenRouter for split: {e}")
            return []

    def build_branch_recursive(self, text: str, current_page: int, previous_context: Optional[str] = None) -> Branch:
        """
        Recursively splits text into smaller branches until it hits atomic leaf nodes.
        previous_context is passed to tell the LLM what section the prior page ended on.
        """
        sub_sections = self._ask_llm_to_split(text, previous_context)

        if len(sub_sections) <= 1:
            header = sub_sections[0]["header"] if sub_sections else "Atomic Node"
            content = sub_sections[0]["content"] if sub_sections else text
            return Branch(
                header=header, 
                summary="",           
                content=content,         
                children=[],
                page_number=current_page,
                document_id=self.document_id
            )
            
        children_branches = []
        for section in sub_sections:
            child_branch = self.build_branch_recursive(
                text=section["content"], 
                current_page=current_page
            )
            child_branch.header = section["header"]
            children_branches.append(child_branch)
            
        parent_branch = Branch(
            header=f"{self.document_id} - {current_page}", 
            summary="",           
            content=None,         
            children=children_branches,
            page_number=current_page,
            document_id=self.document_id
        )
        
        for child in children_branches:
            child.parent = parent_branch
            
        return parent_branch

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
                model="google/gemma-4-26b-a4b-it",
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

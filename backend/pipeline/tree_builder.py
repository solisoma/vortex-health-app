from typing import List, Optional
from openrouter import OpenRouter
from .ingestion_models import Branch, SplitSectionList, ClusteringResponse
import json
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

    def _ask_llm_to_cluster(self, children: List[Branch], max_size: int) -> ClusteringResponse:
        """
        Asks the LLM to group the given children into semantic clusters.
        Each cluster should have at most max_size members.
        Returns a ClusteringResponse with cluster names and child index assignments.
        """
        children_text = "\n".join([
            f"[{i}] {c.header}: {c.summary}"
            for i, c in enumerate(children)
        ])

        prompt = (
            f"You are organizing a document's sections into semantic clusters.\n\n"
            f"Group the following {len(children)} sections into thematic clusters.\n"
            f"Rules:\n"
            f"  - Each cluster must have AT MOST {max_size} members.\n"
            f"  - Every section index must appear in exactly one cluster.\n"
            f"  - Give each cluster a short, descriptive name (3-6 words).\n"
            f"  - Group by semantic similarity, not by order.\n\n"
            f"Sections:\n{children_text}"
        )

        try:
            response = self.client.chat.send(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                response_format=get_json_schema_for_model(ClusteringResponse),
                temperature=0
            )
            data = response.choices[0].message.content
            if isinstance(data, str):
                data = json.loads(data)
            return ClusteringResponse(**data)
        except Exception as e:
            print(f"  [Cluster error] {e}")
            # Fallback: put all children in one cluster
            return ClusteringResponse(clusters=[
                {"cluster_name": "General", "child_indices": list(range(len(children)))}
            ])

    def cluster_tree_recursive(self, node: Branch, N: int = 5):
        """
        Post-processing pass that enforces a maximum fanout of N children per node.
        Traverses bottom-up: deepest nodes are clustered first.
        If a resulting cluster still has > N children (uneven LLM split), it is
        recursively clustered again until the invariant holds.
        """
        if not node.children:
            return  # Leaf node — nothing to cluster

        # ── Bottom-up: cluster children's subtrees first ──
        for child in node.children:
            self.cluster_tree_recursive(child, N)

        # ── Check if this node's children exceed the limit ──
        if len(node.children) <= N:
            return  # Already within limit

        print(f"  [Cluster] '{node.header}' has {len(node.children)} children → clustering into groups of ≤{N}")

        clustering = self._ask_llm_to_cluster(node.children, max_size=N)

        cluster_nodes = []
        for assignment in clustering.clusters:
            # Resolve indices safely
            cluster_children = [
                node.children[i]
                for i in assignment.child_indices
                if 0 <= i < len(node.children)
            ]
            if not cluster_children:
                continue

            # Summarize the cluster from its children's existing summaries
            combined = " ".join(c.summary for c in cluster_children if c.summary)
            cluster_summary = self._ask_llm_to_summarize(combined)

            cluster_node = Branch(
                header=assignment.cluster_name,
                summary=cluster_summary,
                content=None,
                children=cluster_children,
                page_number=cluster_children[0].page_number,
                document_id=self.document_id
            )
            cluster_nodes.append(cluster_node)

            # If the LLM made an uneven split and this cluster still has > N children,
            # recurse immediately to enforce the invariant.
            if len(cluster_children) > N:
                self.cluster_tree_recursive(cluster_node, N)

        # Replace this node's children with the new cluster nodes
        node.children = cluster_nodes
    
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

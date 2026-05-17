from typing import List, Optional
from openai import OpenAI
from .ingestion_models import Branch, SplitSectionList, ClusteringResponse
import json
import os
from concurrent.futures import ThreadPoolExecutor
from core.utils import get_json_schema_for_model
from dotenv import load_dotenv

load_dotenv(override=True)

class TreeBuilder:
    def __init__(self, document_id: str):
        use_ollama = os.getenv("OLLAMA_ENABLED", "false").lower() == "true"

        self.document_id = document_id
        self.model = os.getenv("TREE_BUILDER_MODEL")
        if use_ollama:
            self.client = OpenAI(
                base_url="http://localhost:11434/v1",
                api_key="ollama",
            )
        else:
            self.client = OpenAI(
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
            response = self.client.chat.completions.create(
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

    def build_branch_recursive(self, text: str, current_page: int, previous_context: Optional[str] = None, metadata: Optional[dict] = None) -> List[Branch]:
        """
        Recursively splits text into semantic branches.
        Returns a LIST of branches — avoiding a dummy wrapper layer.
        - Atomic text (1 section) → returns [single leaf Branch]
        - Multiple sections → returns [branch_A, branch_B, ...] each of which
          may recursively have their own children.
        """
        sub_sections = self._ask_llm_to_split(text, previous_context)

        if len(sub_sections) <= 1:
            header = sub_sections[0]["header"] if sub_sections else "Atomic Node"
            content = sub_sections[0]["content"] if sub_sections else text
            return [Branch(
                header=header,
                summary="",
                content=content,
                children=[],
                page_number=current_page,
                document_id=self.document_id,
                metadata=metadata or {}
            )]

        def process_section(section):
            """Helper to process a single sub-section in parallel."""
            sub_branches = self.build_branch_recursive(
                text=section["content"],
                current_page=current_page,
                metadata=metadata
            )
            return {"header": section["header"], "branches": sub_branches}

        # Process sub-sections concurrently
        top_level_branches = []
        max_workers = min(len(sub_sections), 10)
        
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            # executor.map preserves the order of sub_sections
            results = list(executor.map(process_section, sub_sections))

        for res in results:
            section_header = res["header"]
            sub_branches = res["branches"]

            if len(sub_branches) == 1:
                sub_branches[0].header = section_header
                top_level_branches.append(sub_branches[0])
            else:
                parent = Branch(
                    header=section_header,
                    summary="",
                    content=None,
                    children=sub_branches,
                    page_number=current_page,
                    document_id=self.document_id,
                    metadata=metadata or {}
                )
                for child in sub_branches:
                    child.parent = parent
                top_level_branches.append(parent)

        return top_level_branches

    def _ask_llm_to_summarize(self, text: str) -> str:
        """
        Pass text to Gemma to generate a highly concise summary.
        Used for leaf and section nodes.
        """
        system_prompt = (
            "You are a highly concise summarization assistant. "
            "Write a 1-2 sentence summary of the text provided by the user. "
            "Respond directly with the summary, no introductory words."
        )
        try:
            response = self.client.chat.completions.create(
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

    def _ask_llm_to_cluster_summary(self, cluster_children: List[Branch]) -> str:
        """
        Generates a keyword-preserving summary for a cluster node.
        Unlike the general summarizer, this explicitly retains specific named
        topics, methods, and entities so the LLM router can navigate accurately.
        """
        child_info = "\n".join([
            f"- {c.header}: {c.summary.split('.')[0] if c.summary else ''}"
            for c in cluster_children
        ])
        prompt = (
            f"The following sections have been grouped into a cluster:\n\n"
            f"{child_info}\n\n"
            f"Write a 1-2 sentence summary of what this cluster covers. "
            f"Rules:\n"
            f"  - You MUST mention specific named topics, methods, techniques, "
            f"drugs, or entities by name.\n"
            f"  - Do NOT replace them with vague categories (e.g. do not write "
            f"'diagnostic methods' when you can write 'PCR, RDTs, and LAMP').\n"
            f"  - The summary guides navigation, so precision matters more than brevity."
        )
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"  [Cluster summary error] {e}")
            return ", ".join(c.header for c in cluster_children)

    def summarize_tree_recursive(self, node: Branch):
        """
        Recursively travels to the bottom of the tree, generates summaries for leaf nodes,
        and then rolls them up to generate parent summaries.
        Uses ThreadPoolExecutor to run sibling branches concurrently.
        """
        if not node.children:
            if node.content and not node.summary:
                node.summary = self._ask_llm_to_summarize(node.content)
            return



        # Fire child summarizations concurrently
        max_workers = min(len(node.children), 20)
        if max_workers > 0:
            with ThreadPoolExecutor(max_workers=max_workers) as executor:
                # We don't need results, just waiting for the mutable objects to update
                list(executor.map(self.summarize_tree_recursive, node.children))

        # Collect child summaries that successfully generated
        child_summaries = [child.summary for child in node.children if child.summary]

        def _batch_summarize(summaries: List[str]) -> str:
            if not summaries:
                return "No summary available."
            if len(summaries) == 1:
                return summaries[0]

            batch_size = 50
            if len(summaries) > batch_size:
                batches = [summaries[i:i + batch_size] for i in range(0, len(summaries), batch_size)]

                def summarize_batch(batch):
                    return self._ask_llm_to_summarize(" ".join(batch))

                with ThreadPoolExecutor(max_workers=min(len(batches), 10)) as executor:
                    batch_results = list(executor.map(summarize_batch, batches))

                # Recurse until we have a single summary
                return _batch_summarize(batch_results)
            else:
                return self._ask_llm_to_summarize(" ".join(summaries))

        node.summary = _batch_summarize(child_summaries)

    def _ask_llm_to_cluster(self, children: List[Branch], max_size: int, batch_size: int = 50) -> ClusteringResponse:
        """
        Clusters children into semantic groups of at most max_size members.
        Splits into batches of batch_size and fires all batches concurrently
        via ThreadPoolExecutor (I/O-bound: threads release the GIL during
        network calls, so all batches run in parallel).
        Results from each batch are remapped to global indices and merged.
        """

        from .ingestion_models import ClusterAssignment

        # Build (global_offset, batch) pairs
        batches = [
            (start, children[start : start + batch_size])
            for start in range(0, len(children), batch_size)
        ]

        def cluster_batch(args: tuple) -> List[ClusterAssignment]:
            global_offset, batch = args

            children_text = "\n".join([
                f"[{i}] {c.header}: {c.summary.split('.')[0].strip() if c.summary else 'No summary.'}"
                for i, c in enumerate(batch)
            ])
            prompt = (
                f"You are organizing a document's sections into semantic clusters.\n\n"
                f"Group the following {len(batch)} sections into thematic clusters.\n"
                f"Rules:\n"
                f"  - Each cluster must have AT MOST {max_size} members.\n"
                f"  - Every section index must appear in exactly one cluster.\n"
                f"  - Give each cluster a short, descriptive name (3-6 words).\n"
                f"  - Group by semantic similarity, not by order.\n\n"
                f"Sections:\n{children_text}"
            )

            try:
                response = self.client.chat.completions.create(
                    model=self.model,
                    messages=[{"role": "user", "content": prompt}],
                    response_format=get_json_schema_for_model(ClusteringResponse),
                    temperature=0
                )
                data = response.choices[0].message.content
                if isinstance(data, str):
                    data = json.loads(data)
                batch_result = ClusteringResponse(**data)
            except Exception as e:
                print(f"  [Cluster error] batch at offset {global_offset}: {e}")
                # Fallback: treat each item as its own single-item cluster
                batch_result = ClusteringResponse(clusters=[
                    {"cluster_name": batch[i].header, "child_indices": [i]}
                    for i in range(len(batch))
                ])

            # Remap local batch indices → global indices immediately in the worker
            remapped = []
            for assignment in batch_result.clusters:
                global_indices = [
                    global_offset + local_i
                    for local_i in assignment.child_indices
                    if 0 <= local_i < len(batch)
                ]
                if global_indices:
                    remapped.append(ClusterAssignment(
                        cluster_name=assignment.cluster_name,
                        child_indices=global_indices
                    ))
            return remapped

        # Fire all batches concurrently; cap workers to avoid API rate limits
        max_workers = min(len(batches), 10)
        all_clusters: List[ClusterAssignment] = []

        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            # executor.map preserves submission order for deterministic output
            for batch_clusters in executor.map(cluster_batch, batches):
                all_clusters.extend(batch_clusters)

        return ClusteringResponse(clusters=all_clusters)

    def cluster_tree_recursive(self, node: Branch, N: int = 5):
        """
        Post-processing pass that enforces a maximum fanout of N children per node.
        Traverses bottom-up: deepest nodes are clustered first.
        If a resulting cluster still has > N children (uneven LLM split), it is
        recursively clustered again until the invariant holds.
        """
        if not node.children:
            return 

        for child in node.children:
            self.cluster_tree_recursive(child, N)

        if len(node.children) <= N:
            return
        print(f"  [Cluster] '{node.header}' has {len(node.children)} children → clustering into groups of ≤{N}")

        clustering = self._ask_llm_to_cluster(node.children, max_size=N)

        mentioned_indices = set()
        for assignment in clustering.clusters:
            mentioned_indices.update(assignment.child_indices)

        missing_indices = [i for i in range(len(node.children)) if i not in mentioned_indices]
        if missing_indices:
            print(f"  [Cluster] {len(missing_indices)} section(s) omitted — re-clustering orphans...")
            orphan_children = [node.children[i] for i in missing_indices]
            orphan_clustering = self._ask_llm_to_cluster(orphan_children, max_size=N)

            # Remap the orphan-local indices back to the original node.children indices
            for orphan_assignment in orphan_clustering.clusters:
                remapped = [missing_indices[j] for j in orphan_assignment.child_indices
                            if 0 <= j < len(missing_indices)]
                if remapped:
                    from .ingestion_models import ClusterAssignment
                    clustering.clusters.append(ClusterAssignment(
                        cluster_name=orphan_assignment.cluster_name,
                        child_indices=remapped
                    ))


        def process_cluster(assignment) -> Optional[Branch]:
            cluster_children = [
                node.children[i]
                for i in assignment.child_indices
                if 0 <= i < len(node.children)
            ]
            if not cluster_children:
                return None

            # This LLM call is now executed concurrently
            cluster_summary = self._ask_llm_to_cluster_summary(cluster_children)

            min_page = min(
                (c.page_number for c in cluster_children if c.page_number is not None),
                default=None
            )

            cluster_node = Branch(
                header=assignment.cluster_name,
                summary=cluster_summary,
                content=None,
                children=cluster_children,
                page_number=min_page,
                document_id=self.document_id
            )

            for child in cluster_children:
                child.parent = cluster_node

            if len(cluster_children) > N:
                self.cluster_tree_recursive(cluster_node, N)

            return cluster_node

        cluster_nodes = []
        max_workers = min(len(clustering.clusters), 10)
        if max_workers > 0:
            with ThreadPoolExecutor(max_workers=max_workers) as executor:
                # Use executor.map to maintain deterministic ordering
                results = executor.map(process_cluster, clustering.clusters)
                for res in results:
                    if res:
                        cluster_nodes.append(res)

        node.children = cluster_nodes
        if len(cluster_nodes) > N:
            print(f"  [Cluster] {len(cluster_nodes)} clusters still > N={N} — creating meta-clusters...")
            self.cluster_tree_recursive(node, N)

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

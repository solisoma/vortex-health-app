import json
import os
import re
from dataclasses import dataclass
from typing import List, Optional, Union
from dotenv import load_dotenv
from openai import OpenAI
from core.query_models import ResearchResponse, DynamicDataRow, ChartConfiguration, PageCitation
from core.utils import get_json_schema_for_model
from .retrieval_models import RouterResponse

load_dotenv(override=True)


@dataclass
class ContextChunk:
    """A single piece of retrieved context, collected during tree traversal."""
    content: str
    header: str
    page_number: Optional[int]
    document_id: Optional[str]
    source: str  # "summary" or "content"
    metadata: Optional[dict] = None

    def format(self) -> str:
        timestamp = self.metadata.get("timestamp") if self.metadata else None
        ts_str = f" | Timestamp: {timestamp}" if timestamp else ""
        return (
            f"[{self.source.upper()}] {self.header} "
            f"(Page {self.page_number}, Doc: {self.document_id}{ts_str})\n"
            f"{self.content}"
        )



class DocumentRetriever:
    """
    Traverses the RAPTOR document tree using LLM-guided routing.
    No vectors needed — the LLM decides which branches are relevant at each level.
    """

    def __init__(self, document_id: Union[str, List[str]] = "default_doc", tree_path: Optional[str] = "output.json"):
        from pipeline.utils.storage.storage_manager import StorageManager
        
        if isinstance(document_id, list) and len(document_id) > 1:
            from pipeline.tree_builder import TreeBuilder
            from pipeline.utils.core.helper_fns import deserialize_branch, serialize_branch
            from pipeline.ingestion_models import Branch
            
            trees_and_n = []
            for doc_id in document_id:
                res = StorageManager.load_document_tree_with_n(doc_id)
                if res:
                    trees_and_n.append(res)
            
            if not trees_and_n:
                raise ValueError("None of the provided document trees were found in the database.")
            
            print(f"Merging {len(trees_and_n)} trees...")
            # Find max N among the retrieved trees
            max_n = max([n for _, n in trees_and_n])
            
            # Create a merged root
            children = [deserialize_branch(tree_data) for tree_data, _ in trees_and_n]
            merged_root = Branch(
                header="Merged Document Repository",
                summary="Merged research documents.",
                content=None,
                children=children,
                page_number=None,
                document_id="merged_documents"
            )
            for child in children:
                child.parent = merged_root
                
            tree_builder = TreeBuilder(document_id="merged_documents")
            tree_builder.cluster_tree_recursive(merged_root, N=max_n)
            
            self.tree = serialize_branch(merged_root)
        else:
            # Handle single document
            doc_id = document_id[0] if isinstance(document_id, list) else document_id
            
            # Try loading from database first
            self.tree = StorageManager.load_document_tree(doc_id)
            
            # Fallback to local JSON if DB is empty
            if not self.tree and tree_path and os.path.exists(tree_path):
                print(f"Tree for '{doc_id}' not found in DB. Falling back to {tree_path}...")
                with open(tree_path, "r", encoding="utf-8") as f:
                    self.tree = json.load(f)
            
            if not self.tree:
                raise ValueError(f"No document tree found for '{doc_id}' in database or local file.")

        use_ollama = os.getenv("OLLAMA_ENABLED", "false").lower() == "true"
        self.model = os.getenv("RETRIEVAL_MODEL")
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
        self._collected: List[ContextChunk] = []

    def _ask_router(self, children: list, query: str, batch_size: int = 50) -> RouterResponse:
        """
        Presents sibling summaries to the LLM. If the number of children exceeds
        batch_size, it splits them into batches and queries the router concurrently
        to avoid context window explosion.
        Returns only the relevant children and what action to take on each.
        """
        from concurrent.futures import ThreadPoolExecutor
        from .retrieval_models import ChildDecision

        batches = [
            (start, children[start : start + batch_size])
            for start in range(0, len(children), batch_size)
        ]

        def route_batch(args: tuple) -> List[ChildDecision]:
            global_offset, batch = args

            children_text = "\n".join([
                f"[{i}] Header: {c.get('header', 'Untitled')} "
                f"(Timestamp: {c.get('metadata', {}).get('timestamp') or 'N/A'})\n"
                f"    Summary: {c.get('summary') or 'No summary available.'}"
                for i, c in enumerate(batch)
            ])

            prompt = (
                f"Query: {query}\n\n"
                f"Below are child sections of a document.\n\n"
                f"Your task:\n"
                f"1. Identify which children are relevant to the query (omit the rest entirely).\n"
                f"2. For each relevant child, assign an action:\n\n"
                f"   DEFAULT: always choose DRILL.\n\n"
                f"   ONLY choose ANSWER if the query is explicitly summarizing in tone — "
                f"i.e. it uses words like 'summarize', 'overview', 'what is ... about', "
                f"'briefly describe', 'give me a general idea', or is clearly asking for "
                f"a high-level understanding rather than specific details.\n\n"
                f"   In all other cases — specific facts, values, mechanisms, lists, "
                f"procedures, comparisons, dates, names — choose DRILL so we can retrieve "
                f"the actual content.\n\n"
                f"Children:\n{children_text}"
            )

            try:
                response = self.client.chat.completions.create(
                    model=self.model,
                    messages=[{"role": "user", "content": prompt}],
                    response_format=get_json_schema_for_model(RouterResponse),
                    temperature=0
                )
                data = response.choices[0].message.content
                if isinstance(data, str):
                    data = json.loads(data)
                batch_result = RouterResponse(**data)
            except Exception as e:
                print(f"  [Router error] batch at offset {global_offset}: {e}")
                return []

            # Remap local batch indices to global indices in the original list
            remapped_decisions = []
            for decision in batch_result.relevant_children:
                local_idx = decision.index
                if 0 <= local_idx < len(batch):
                    decision.index = global_offset + local_idx
                    remapped_decisions.append(decision)
            return remapped_decisions

        all_decisions: List[ChildDecision] = []
        max_workers = min(len(batches), 10)

        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            # We don't care about order here since we just need the list of relevant children
            for batch_decisions in executor.map(route_batch, batches):
                all_decisions.extend(batch_decisions)

        return RouterResponse(relevant_children=all_decisions)

    def _search(self, node: dict, query: str):
        """
        Recursively traverses the RAPTOR tree.
        - Leaf nodes: collect content directly.
        - Non-leaf nodes: ask the router which children are relevant and with what action.
        """
        children = node.get("children", [])

        # ── Leaf node: collect raw content ──
        if not children:
            content = node.get("content") or node.get("summary", "")
            if content:
                self._collected.append(ContextChunk(
                    content=content,
                    header=node.get("header", ""),
                    page_number=node.get("page_number"),
                    document_id=node.get("document_id"),
                    source="content",
                    metadata=node.get("metadata", {})
                ))
            return

        # ── Non-leaf node: route through LLM ──
        try:
            router_response = self._ask_router(children, query)
        except Exception as e:
            print(f"  [Router error] {e}")
            return

        if not router_response.relevant_children:
            print(f"  [Router] No relevant children found under '{node.get('header')}'")
            return

        drill_children = []

        for decision in router_response.relevant_children:
            idx = decision.index
            if idx < 0 or idx >= len(children):
                print(f"  [Router] Invalid index {idx}, skipping.")
                continue

            child = children[idx]
            print(f"  → [{decision.action}] {child.get('header', 'Untitled')}")

            if decision.action == "ANSWER":
                # Summary is enough — collect it and stop here
                summary = child.get("summary", "")
                if summary:
                    self._collected.append(ContextChunk(
                        content=summary,
                        header=child.get("header", ""),
                        page_number=child.get("page_number"),
                        document_id=child.get("document_id"),
                        source="summary",
                        metadata=child.get("metadata", {})
                    ))
            elif decision.action == "DRILL":
                drill_children.append(child)

        # ── Traverse all DRILL branches concurrently ──
        if drill_children:
            from concurrent.futures import ThreadPoolExecutor
            max_workers = min(len(drill_children), 10)
            with ThreadPoolExecutor(max_workers=max_workers) as executor:
                # Pass query to each child search
                list(executor.map(lambda c: self._search(c, query), drill_children))

    def _generate_final_answer(self, query: str) -> ResearchResponse:
        """
        Takes all collected context chunks and asks the LLM to produce
        a structured ResearchResponse with citations.
        """
        if not self._collected:
            return ResearchResponse(
                narrative_summary="No relevant information was found in the document for this query.",
                data_table=None,
                chart=None,
                all_citations=[]
            )

        context_text = "\n\n---\n\n".join([chunk.format() for chunk in self._collected])

        system_prompt = (
            "You are a medical research assistant. "
            "Answer the user's query using ONLY the provided context. "
            "For information retrieved from video or audio files, you MUST include the [Start - End] timestamp "
            "provided in the context header to justify your claims."
        )
        user_prompt = f"Query: {query}\n\nContext:\n{context_text}"

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            response_format=get_json_schema_for_model(ResearchResponse, strict=False),
            temperature=0
        )

        raw = response.choices[0].message.content

        try:
            data = json.loads(raw) if isinstance(raw, str) else raw
            return ResearchResponse(**data)
        except (json.JSONDecodeError, Exception) as e:
            print(f"  [Warning] Full JSON parse failed ({e}). Attempting partial extraction...")

            def _extract_field(text: str, field: str, default):
                """Extract a top-level JSON field value using bracket matching."""
                m = re.search(rf'"{{field}}"\s*:\s*'.replace('{field}', field), text)
                if not m:
                    return default
                start = m.end()
                if start >= len(text):
                    return default
                ch = text[start]
                if ch == 'n':  # null
                    return default
                if ch not in '[{':
                    return default
                closer = ']' if ch == '[' else '}'
                depth = 0
                for i in range(start, len(text)):
                    if text[i] == ch:
                        depth += 1
                    elif text[i] == closer:
                        depth -= 1
                        if depth == 0:
                            try:
                                return json.loads(text[start:i + 1])
                            except Exception:
                                return default
                return default

            # narrative_summary (string — use regex)
            narrative_match = re.search(
                r'"narrative_summary"\s*:\s*"(.*?)"(?:\s*,|\s*})',
                raw,
                re.DOTALL
            )
            narrative = narrative_match.group(1).replace('\\n', '\n') if narrative_match else (
                "Response was generated but could not be fully parsed due to length."
            )

            # data_table
            try:
                raw_table = _extract_field(raw, "data_table", None)
                data_table = [DynamicDataRow(**r) for r in raw_table] if raw_table else None
            except Exception:
                data_table = None

            # chart
            try:
                raw_chart = _extract_field(raw, "chart", None)
                chart = ChartConfiguration(**raw_chart) if raw_chart else None
            except Exception:
                chart = None

            # all_citations
            try:
                raw_citations = _extract_field(raw, "all_citations", [])
                all_citations = [PageCitation(**c) for c in raw_citations] if raw_citations else []
            except Exception:
                all_citations = []

            return ResearchResponse(
                narrative_summary=narrative,
                data_table=data_table,
                chart=chart,
                all_citations=all_citations
            )

    def query(self, user_query: str) -> ResearchResponse:
        """
        Main entry point. Runs the full retrieval pipeline:
        1. LLM-guided tree traversal to collect relevant context
        2. Final LLM call to generate the structured ResearchResponse
        """
        self._collected = []  # Reset for each new query

        print(f"\nQuery: '{user_query}'")
        print("Starting tree traversal...")
        self._search(self.tree, user_query)
        print(f"\nTraversal complete. Collected {len(self._collected)} context chunk(s).")

        print("Generating final answer...")
        return self._generate_final_answer(user_query)

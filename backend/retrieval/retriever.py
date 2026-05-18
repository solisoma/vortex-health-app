import os
import json
import re
from dataclasses import dataclass
from typing import List, Optional, Union, Generator, Any
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
from openai import OpenAI

from core.query_models import ResearchResponse, DynamicDataRow, ChartConfiguration, PageCitation
from core.utils import get_json_schema_for_model, serialize_data, tool_definition
from .retrieval_models import RouterResponse, ChildDecision
from pipeline.utils.storage.storage_manager import StorageManager
from pipeline.utils.core.helper_fns import deserialize_branch, serialize_branch
from pipeline.ingestion_models import Branch
from pipeline.tree_builder import TreeBuilder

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
    Agentic Research Agent with Live Traversal Streaming.
    Exposes its internal 'drilling' process to the frontend in real-time.
    """

    def __init__(self, document_id: Union[str, List[str]], tree_path: str = None, cancel_event: "threading.Event" = None):
        if isinstance(document_id, list) and len(document_id) > 1:
            trees_and_n = []
            for d_id in document_id:
                res = StorageManager.load_document_tree_with_n(d_id)
                if res: trees_and_n.append(res)
            
            if not trees_and_n:
                raise ValueError("None of the document trees were found in the database.")
            
            max_n = max([n for _, n in trees_and_n])
            children = [deserialize_branch(tree_data) for tree_data, _ in trees_and_n]
            merged_root = Branch(
                header="Merged Document Repository",
                summary="Merged research documents.",
                content=None,
                children=children,
                page_number=None,
                document_id="merged_documents"
            )
            for child in children: child.parent = merged_root
                
            tree_builder = TreeBuilder(document_id="merged_documents")
            tree_builder.cluster_tree_recursive(merged_root, N=max_n)
            self.tree = serialize_branch(merged_root)
        else:
            doc_id = document_id[0] if isinstance(document_id, list) else document_id
            self.tree = StorageManager.load_document_tree(doc_id)
            if not self.tree and tree_path and os.path.exists(tree_path):
                with open(tree_path, "r", encoding="utf-8") as f:
                    self.tree = json.load(f)
            
            if not self.tree:
                raise ValueError(f"No document tree found for '{doc_id}'.")

        self.model = os.getenv("RETRIEVAL_MODEL")
        self.client = OpenAI(
            api_key=os.getenv("LLM_API_KEY"),
            base_url=os.getenv("LLM_BASE_URL") or None
        )
        self.final_result = None
        self._collected: List[ContextChunk] = []
        import threading as _threading
        self._cancel_event: _threading.Event = cancel_event or _threading.Event()

    def _ask_router(self, children: list, query: str, batch_size: int = 50) -> RouterResponse:
        batches = [(start, children[start : start + batch_size])
                   for start in range(0, len(children), batch_size)]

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
                data = json.loads(response.choices[0].message.content)
                batch_result = RouterResponse(**data)
                
                remapped = []
                for decision in batch_result.relevant_children:
                    if 0 <= decision.index < len(batch):
                        decision.index += global_offset
                        remapped.append(decision)
                return remapped
            except Exception as e:
                print(f"  [Router Error] {e}")
                return []

        all_decisions = []
        with ThreadPoolExecutor(max_workers=10) as executor:
            for batch_decisions in executor.map(route_batch, batches):
                all_decisions.extend(batch_decisions)
        return RouterResponse(relevant_children=all_decisions)

    def _search_recursive(self, node: dict, query: str, update_sink: Any = None):
        """Recursively traverses the RAPTOR tree concurrently. Optionally sinks drill events to a queue."""
        if self._cancel_event.is_set():
            return
        children = node.get("children", [])
        if not children:
            content = node.get("content") or node.get("summary", "")
            if content:
                self._collected.append(ContextChunk(
                    content=content, header=node.get("header", ""),
                    page_number=node.get("page_number"), document_id=node.get("document_id"),
                    source="content", metadata=node.get("metadata", {})
                ))
            return

        try:
            if self._cancel_event.is_set():
                return
            router_res = self._ask_router(children, query)
            if not router_res.relevant_children:
                return

            drill_targets = []
            for dec in router_res.relevant_children:
                child = children[dec.index]
                header = child.get('header', 'Untitled')
                
                # Report drilling progress to queue (thread-safe)
                if update_sink is not None:
                    update_sink.put(serialize_data("drill", f"{dec.action}: {header}"))
                
                print(f"    → [{dec.action}] {header}")
                
                if dec.action == "ANSWER":
                    summary = child.get("summary", "")
                    if summary:
                        self._collected.append(ContextChunk(
                            content=summary, header=header,
                            page_number=child.get("page_number"), document_id=child.get("document_id"),
                            source="summary", metadata=child.get("metadata", {})
                        ))
                else:
                    drill_targets.append(child)
            
            if drill_targets:
                with ThreadPoolExecutor(max_workers=5) as executor:
                    list(executor.map(lambda c: self._search_recursive(c, query, update_sink), drill_targets))
        except Exception as e:
            print(f"  [Search Error] {e}")

    @tool_definition("Deeply searches the medical document library using a parallelized traversal engine.")
    def search_library(self, sub_query: str) -> str:
        """
        sub_query: A specific query to find facts, values, or comparisons in the documents.
        """
        self._collected = []
        self._search_recursive(self.tree, sub_query)
        if not self._collected:
            return "No specific information found for this sub-query."
        return "\n\n---\n\n".join([c.format() for c in self._collected])

    def search_library_stream(self, sub_query: str) -> Generator[str, None, str]:
        """
        A generator wrapper that yields drill events in real-time using a thread-safe Queue.
        """
        import queue
        import threading
        
        print(f"\n[Agent Action] Querying Library: '{sub_query}'")
        self._collected = []
        q = queue.Queue()
        
        def background_search():
            self._search_recursive(self.tree, sub_query, update_sink=q)
            q.put(None) # Sentinel to close the generator

        # Start search in background so we can yield from the queue in the main thread
        search_thread = threading.Thread(target=background_search)
        search_thread.start()
        
        while True:
            event = q.get()
            if event is None: # Sentinel received
                break
            yield event
            
        print(f"Traversal complete. Collected {len(self._collected)} context chunk(s).")
        
        if not self._collected:
            return "No specific information found for this sub-query."
        return "\n\n---\n\n".join([c.format() for c in self._collected])
            
        print(f"Traversal complete. Collected {len(self._collected)} context chunk(s).")
        
        if not self._collected:
            return "No specific information found for this sub-query."
        return "\n\n---\n\n".join([c.format() for c in self._collected])

    def query_stream(self, user_query: str) -> Generator[str, None, None]:
        """Agentic loop with real-time SSE updates including 'drill' events."""
        yield serialize_data("thought", f"Analyzing medical query: '{user_query}'...")

        messages = [
            {
                "role": "system", 
                "content": (
                    "You are a strictly evidence-based Medical Research Agent. "
                    "Your primary goal is to answer queries using ONLY the 'search_library' tool. "
                    "\n\nGROUNDING RULES:\n"
                    "1. PRIORITIZE the information found in the documents over your own internal knowledge.\n"
                    "2. Do NOT hallucinate data points. If a specific value (e.g. dosage) is not in the documents, do not guess.\n"
                    "3. When calling 'search_library', use precise keywords to extract the most relevant data.\n"
                    "4. HIPAA COMPLIANCE: If you find real patient names or PII in the documents, you MUST de-identify them. Replace real names with generic identifiers (e.g., 'Patient A', 'Patient ID #123') in all summaries and data tables."
                    "5. Your final report must be a comprehensive ResearchResponse grounded in the evidence found."
                )
            },
            {"role": "user", "content": user_query}
        ]
        
        tools = [self.search_library.tool_spec]

        for step in range(5):
            if self._cancel_event.is_set():
                yield serialize_data("cancelled", "Analysis cancelled by user")
                return

            response = self.client.chat.completions.create(
                model=self.model, messages=messages, tools=tools, tool_choice="auto"
            )
            msg = response.choices[0].message
            messages.append(msg)

            if not msg.tool_calls: break

            for tc in msg.tool_calls:
                if self._cancel_event.is_set():
                    yield serialize_data("cancelled", "Analysis cancelled by user")
                    return

                args = json.loads(tc.function.arguments)
                sq = args.get("sub_query")
                yield serialize_data("action", f"Drilling into documents for: '{sq}'...")

                # CALL THE STREAMING WRAPPER
                context_gen = self.search_library_stream(sq)
                try:
                    while True:
                        if self._cancel_event.is_set():
                            yield serialize_data("cancelled", "Analysis cancelled by user")
                            return
                        part = next(context_gen)
                        yield part # Yield 'drill' SSE events to FE
                except StopIteration as e:
                    # The return value of the generator is the final context string
                    res_context = e.value

                messages.append({"role": "tool", "tool_call_id": tc.id, "name": "search_library", "content": res_context})

        if self._cancel_event.is_set():
            yield serialize_data("cancelled", "Analysis cancelled by user")
            return

        yield serialize_data("thought", "Compiling final evidence-based report...")
        
        final = self.client.chat.completions.create(
            model=self.model,
            messages=messages + [{"role": "system", "content": "Generate the final ResearchResponse JSON. Use ONLY the evidence retrieved in the tool calls. Prioritize document facts over all else."}],
            response_format=get_json_schema_for_model(ResearchResponse, strict=False),
            temperature=0
        )
        
        raw = final.choices[0].message.content
        try:
            data = json.loads(raw) if isinstance(raw, str) else raw
            result = ResearchResponse(**data)
            self.final_result = result.model_dump()
            yield serialize_data("result", result, is_dict=True)
        except:
            result = self._parse_fallback(raw)
            self.final_result = result.model_dump()
            yield serialize_data("result", result, is_dict=True)

    def _parse_fallback(self, raw: str) -> ResearchResponse:
        """Bracket-matching fallback for structured extraction."""
        def _extract(text, field, default):
            m = re.search(rf'"{{field}}"\s*:\s*'.replace('{field}', field), text)
            if not m: return default
            start = m.end()
            if start >= len(text) or text[start] not in '[{': return default
            closer, depth = (']' if text[start] == '[' else '}'), 0
            for i in range(start, len(text)):
                if text[i] == text[start]: depth += 1
                elif text[i] == closer:
                    depth -= 1
                    if depth == 0:
                        try: return json.loads(text[start:i+1])
                        except: return default
            return default

        n_m = re.search(r'"narrative_summary"\s*:\s*"(.*?)"(?:\s*,|\s*})', raw, re.DOTALL)
        narrative = n_m.group(1).replace('\\n', '\n') if n_m else "Partial result."
        
        return ResearchResponse(
            narrative_summary=narrative,
            data_table=[DynamicDataRow(**r) for r in _extract(raw, "data_table", [])],
            chart=ChartConfiguration(**_extract(raw, "chart", {})),
            all_citations=[PageCitation(**c) for c in _extract(raw, "all_citations", [])]
        )

    def query(self, user_query: str) -> ResearchResponse:
        res = None
        for update in self.query_stream(user_query):
            try:
                data = json.loads(update.replace("data: ", "").strip())
                if data["type"] == "result": res = ResearchResponse(**data["content"])
            except: continue
        return res

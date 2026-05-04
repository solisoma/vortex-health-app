import { API_BASE_URL, parseSSEStream, type SSEEvent } from "../../lib/api";
import type { DocumentSummary, QueryRequest } from "./types";

// ── Fetch all documents ───────────────────────────────────────────────────────

export async function fetchDocuments(): Promise<DocumentSummary[]> {
  const res = await fetch(`${API_BASE_URL}/documents`);
  if (!res.ok) {
    throw new Error(`Failed to fetch documents: ${res.statusText}`);
  }
  return res.json();
}

// ── Run Analysis (POST /query) — SSE streaming ───────────────────────────────

/**
 * Sends a research query to the backend, streaming SSE events.
 * Yields events of type: 'thought', 'action', 'result'
 */
export async function* runQuery(
  request: QueryRequest,
): AsyncGenerator<SSEEvent> {
  const res = await fetch(`${API_BASE_URL}/query`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    throw new Error(`Query failed: ${res.statusText}`);
  }

  yield* parseSSEStream(res);
}

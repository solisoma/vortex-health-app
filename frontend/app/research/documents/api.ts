import { API_BASE_URL, parseSSEStream, type SSEEvent } from "../../lib/api";


export interface DocumentSummary {
  document_id: string;
  file_name: string | null;
  created_at: string; 
}


export async function fetchDocuments(): Promise<DocumentSummary[]> {
  const res = await fetch(`${API_BASE_URL}/documents`);
  if (!res.ok) {
    throw new Error(`Failed to fetch documents: ${res.statusText}`);
  }
  return res.json();
}


/**
 * Uploads a file to the backend via POST /ingest.
 * Returns an async generator that yields SSE progress events.
 *
 * @param documentId — unique ID for this document
 * @param file — the File object to upload
 */
export async function* ingestDocument(
  documentId: string,
  file: File,
  nValue: number = 5,
  signal?: AbortSignal,
  taskId?: string,
): AsyncGenerator<SSEEvent> {
  const formData = new FormData();
  formData.append("document_id", documentId);
  formData.append("n_value", nValue.toString());
  formData.append("file", file);
  if (taskId) formData.append("task_id", taskId);

  const res = await fetch(`${API_BASE_URL}/ingest`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!res.ok) {
    throw new Error(`Ingestion failed: ${res.statusText}`);
  }

  yield* parseSSEStream(res);
}

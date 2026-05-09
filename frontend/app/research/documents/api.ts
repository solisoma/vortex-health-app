import { API_BASE_URL, parseSSEStream, type SSEEvent } from "../../lib/api";

// Types

export interface DocumentSummary {
  document_id: string;
  file_name: string | null;
  created_at: string; // ISO date string from backend
}

// Fetch all documents

export async function fetchDocuments(): Promise<DocumentSummary[]> {
  const res = await fetch(`${API_BASE_URL}/documents`);
  if (!res.ok) {
    throw new Error(`Failed to fetch documents: ${res.statusText}`);
  }
  return res.json();
}

// Ingest a document (POST /ingest)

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
): AsyncGenerator<SSEEvent> {
  const formData = new FormData();
  formData.append("document_id", documentId);
  formData.append("n_value", nValue.toString());
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/ingest`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error(`Ingestion failed: ${res.statusText}`);
  }

  yield* parseSSEStream(res);
}

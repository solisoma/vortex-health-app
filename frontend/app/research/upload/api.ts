
import type { UploadedFile, FileType, RunAnalysisRequest, RunAnalysisResponse } from "./types";

const API = "http://localhost:8000";

// Helpers

function inferFileType(name: string): FileType {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf": return "PDF";
    case "docx": return "DOCX";
    case "csv": return "CSV";
    case "txt": return "TXT";
    default: return "TXT";
  }
}

// Upload

export async function uploadFile(file: File): Promise<UploadedFile> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API}/documents/ingest`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Upload failed");
  }

  const result = await response.json();

  return {
    id: result.document_id,
    name: result.file_name,
    type: inferFileType(file.name),
    sizeBytes: file.size,
    recordCount: 0,
    status: "ready",
    uploadedAt: new Date(),
  };
}

// Run Analysis — kicks off SSE stream; caller should handle stream in the UI.
export async function runAnalysis(
  req: RunAnalysisRequest,
): Promise<RunAnalysisResponse> {
  const response = await fetch(`${API}/research`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: req.config.customQuery || req.config.goal.name,
      document_ids: req.fileIds,
    }),
  });

  if (!response.ok) throw new Error("Analysis failed");

  // The endpoint returns an SSE stream — return a placeholder and let the
  // UI component consume the stream directly via EventSource / ReadableStream.
  return {
    narrativeSummary: "Analysis initiated. Please check the Citation Viewer for results.",
    chart: { chartType: "bar", title: "Processing", xAxisLabel: "", yAxisLabel: "", dataPoints: [] },
    allCitations: [],
  };
}

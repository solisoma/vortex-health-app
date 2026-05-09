"use client";

import { useState, useCallback, useEffect } from "react";
import { NavHeader, BottomNav } from "../../components/AppHeader";
import FileDropZone from "../../components/upload/FileDropZone";
import {
  fetchDocuments,
  ingestDocument,
  type DocumentSummary,
} from "../../research/documents/api";

//Local types
type IngestionStatus = "uploading" | "processing" | "ready" | "error";

interface TrackedDocument {
  document_id: string;
  file_name: string;
  status: IngestionStatus;
  progress?: string;
  created_at: string;
  error?: string;
}

//Helpers
function generateDocId(): string {
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const TYPE_COLORS: Record<string, string> = {
  pdf: "bg-file-pdf",
  docx: "bg-file-docx",
  txt: "bg-file-txt",
  csv: "bg-file-csv",
};

const TYPE_ICONS: Record<string, string> = {
  pdf: "📄",
  docx: "📝",
  txt: "📃",
  csv: "📊",
};

function getFileExt(name: string): string {
  return (name.split(".").pop() ?? "txt").toLowerCase();
}

//Default ingestion N-value for doctor workspace
const DEFAULT_N_VALUE = 5;

//Page Component

export default function PatientDocumentsPage() {
  const [documents, setDocuments] = useState<TrackedDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch existing documents on mount
  useEffect(() => {
    async function load() {
      try {
        const docs = await fetchDocuments();
        setDocuments(
          docs.map((d: DocumentSummary) => ({
            document_id: d.document_id,
            file_name: d.file_name ?? d.document_id,
            status: "ready" as const,
            created_at: d.created_at,
          })),
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load documents",
        );
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  // Handle new file uploads via POST /ingest
  const handleFilesAdded = useCallback(async (newFiles: File[]) => {
    for (const file of newFiles) {
      const docId = generateDocId();
      const tracked: TrackedDocument = {
        document_id: docId,
        file_name: file.name,
        status: "uploading",
        created_at: new Date().toISOString(),
      };

      // Add placeholder to the list
      setDocuments((prev) => [tracked, ...prev]);

      try {
        // Stream SSE progress events from POST /ingest
        const stream = ingestDocument(docId, file, DEFAULT_N_VALUE);
        for await (const event of stream) {
          if (event.type === "progress") {
            const progressText =
              typeof event.data === "string"
                ? event.data
                : ((event.data as Record<string, unknown>).message as string ??
                  (event.data as Record<string, unknown>).status as string ??
                  "Processing...");
            setDocuments((prev) =>
              prev.map((d) =>
                d.document_id === docId
                  ? { ...d, status: "processing", progress: progressText }
                  : d,
              ),
            );
          } else if (event.type === "result") {
            setDocuments((prev) =>
              prev.map((d) =>
                d.document_id === docId
                  ? { ...d, status: "ready", progress: undefined }
                  : d,
              ),
            );
          }
        }

        // Mark as ready if stream ended without explicit result event
        setDocuments((prev) =>
          prev.map((d) =>
            d.document_id === docId && d.status !== "ready"
              ? { ...d, status: "ready", progress: undefined }
              : d,
          ),
        );
      } catch (err) {
        setDocuments((prev) =>
          prev.map((d) =>
            d.document_id === docId
              ? {
                  ...d,
                  status: "error",
                  error: err instanceof Error ? err.message : "Upload failed",
                }
              : d,
          ),
        );
      }
    }
  }, []);

  const handleRemoveDocument = useCallback((docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.document_id !== docId));
  }, []);

  const readyCount = documents.filter((d) => d.status === "ready").length;
  const processingCount = documents.filter(
    (d) => d.status === "uploading" || d.status === "processing",
  ).length;

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <NavHeader />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-28">
        {/* Page Header */}
        <div className="mt-6 mb-5">
          <h1 className="text-2xl font-bold text-primary">
            Patient Documents
          </h1>
          <p className="text-sm text-text-label mt-1">
            Upload patient records and reports. Attach them during diagnosis for
            AI-powered analysis.
          </p>
        </div>

        {/* Upload Section */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-5 mb-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-nav-blue/10 flex items-center justify-center text-base">
              📁
            </div>
            <div>
              <h2 className="text-sm font-bold text-primary">
                Upload Documents
              </h2>
              <p className="text-xs text-text-label">
                Clinical notes, lab results, and medical reports
              </p>
            </div>
          </div>

          <FileDropZone
            onFilesAdded={handleFilesAdded}
            disabled={processingCount > 0}
          />
        </div>

        {/* Document Library */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-nav-blue/10 flex items-center justify-center text-base">
                📋
              </div>
              <div>
                <h2 className="text-sm font-bold text-primary">
                  Your Documents
                </h2>
                <p className="text-xs text-text-label">
                  {readyCount} document{readyCount !== 1 ? "s" : ""} ready
                  {processingCount > 0 && (
                    <span className="text-nav-blue ml-1">
                      • {processingCount} processing
                    </span>
                  )}
                </p>
              </div>
            </div>

            {documents.length > 0 && (
              <span className="text-xs text-text-muted bg-page-bg px-2.5 py-1 rounded-full font-medium">
                {documents.length} total
              </span>
            )}
          </div>

          {/* Loading State */}
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 border-nav-blue/30 border-t-nav-blue rounded-full animate-spin" />
              <span className="ml-3 text-sm text-text-label">
                Loading documents...
              </span>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="flex items-center gap-3 bg-severe-bg rounded-xl px-4 py-3 mb-4">
              <svg
                className="w-5 h-5 text-severe shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
              <p className="text-sm text-severe">{error}</p>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && documents.length === 0 && (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="w-14 h-14 rounded-2xl bg-nav-blue/10 flex items-center justify-center mb-3">
                <svg
                  className="w-7 h-7 text-nav-blue/50"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
              <p className="text-sm font-semibold text-text-body">
                No documents yet
              </p>
              <p className="text-xs text-text-label mt-1 max-w-xs">
                Upload patient records above. They&apos;ll be available to attach
                during AI diagnosis.
              </p>
            </div>
          )}

          {/* Document Rows */}
          {!isLoading && documents.length > 0 && (
            <div className="flex flex-col gap-2">
              {documents.map((doc) => {
                const ext = getFileExt(doc.file_name);
                return (
                  <div
                    key={doc.document_id}
                    className="flex items-center gap-3 bg-surface rounded-xl border border-border px-4 py-3
                      hover:border-nav-blue/30 transition-all group"
                  >
                    {/* File type icon */}
                    <div
                      className={`w-10 h-10 rounded-lg ${TYPE_COLORS[ext] || "bg-file-txt"} 
                        flex items-center justify-center text-white text-lg shrink-0`}
                    >
                      {TYPE_ICONS[ext] || "📄"}
                    </div>

                    {/* File info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-text-body truncate">
                        {doc.file_name}
                      </p>
                      <p className="text-xs text-text-label mt-0.5">
                        {ext.toUpperCase()} • {formatDate(doc.created_at)}
                        {doc.progress && (
                          <span className="ml-2 text-nav-blue">
                            — {doc.progress}
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Status indicator */}
                    <div className="flex items-center gap-2 shrink-0">
                      {doc.status === "uploading" ||
                      doc.status === "processing" ? (
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 border-2 border-nav-blue/30 border-t-nav-blue rounded-full animate-spin" />
                          <span className="text-xs text-nav-blue font-medium">
                            {doc.status === "uploading"
                              ? "Uploading..."
                              : "Ingesting..."}
                          </span>
                        </div>
                      ) : doc.status === "ready" ? (
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-status-green flex items-center justify-center">
                            <svg
                              className="w-3 h-3 text-white"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={3}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </div>
                          <span className="text-xs text-status-green font-medium">
                            Ready
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <div className="w-5 h-5 rounded-full bg-severe flex items-center justify-center">
                            <svg
                              className="w-3 h-3 text-white"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={3}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </div>
                          <span className="text-xs text-severe font-medium">
                            {doc.error ?? "Failed"}
                          </span>
                        </div>
                      )}

                      {/* Remove button */}
                      <button
                        onClick={() => handleRemoveDocument(doc.document_id)}
                        className="p-1 rounded-lg text-text-label hover:text-severe hover:bg-severe-bg
                          transition-all opacity-0 group-hover:opacity-100"
                        aria-label={`Remove ${doc.file_name}`}
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Security Badge */}
        {documents.length > 0 && (
          <div className="flex items-center gap-2.5 bg-nav-blue/5 rounded-xl px-4 py-3 mt-4">
            <svg
              className="w-5 h-5 text-nav-blue shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            <div>
              <p className="text-xs font-bold text-text-body">
                Your data is secure
              </p>
              <p className="text-[11px] text-text-label leading-tight">
                All files are encrypted and processed in a HIPAA-compliant
                environment.
              </p>
            </div>
          </div>
        )}
      </main>

      <BottomNav active="documents" />
    </div>
  );
}

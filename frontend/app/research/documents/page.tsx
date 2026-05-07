"use client";

import { useState, useCallback, useEffect } from "react";
import FileDropZone from "../../components/upload/FileDropZone";
import { fetchDocuments, ingestDocument, type DocumentSummary } from "./api";

// ── Local types for tracking upload progress ──────────────────────────────────

type IngestionStatus = "uploading" | "processing" | "ready" | "error";

interface TrackedDocument {
  document_id: string;
  file_name: string;
  status: IngestionStatus;
  progress?: string;
  created_at: string;
  error?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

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

// ── Page Component ────────────────────────────────────────────────────────────

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<TrackedDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nValue, setNValue] = useState(5);

  // Fetch existing documents on mount
  useEffect(() => {
    async function load() {
      try {
        const docs = await fetchDocuments();
        setDocuments(
          docs.map((d) => ({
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
  const handleFilesAdded = useCallback(
    async (newFiles: File[]) => {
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
          const stream = ingestDocument(docId, file, nValue);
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
                    ? {
                        ...d,
                        status: "processing",
                        progress: progressText,
                      }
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
                    error:
                      err instanceof Error ? err.message : "Upload failed",
                  }
                : d,
            ),
          );
        }
      }
    },
    [nValue],
  );

  const handleRemoveDocument = useCallback((docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.document_id !== docId));
  }, []);

  const readyCount = documents.filter((d) => d.status === "ready").length;
  const processingCount = documents.filter(
    (d) => d.status === "uploading" || d.status === "processing",
  ).length;

  return (
    <div className="max-w-5xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-strong">
          Document Library
        </h1>
        <p className="text-sm text-text-label mt-1">
          Upload and manage your clinical documents. Once ingested, documents
          are available for AI analysis.
        </p>
      </div>

      {/* Upload Zone + Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Upload Drop Zone — 2 cols */}
        <div className="lg:col-span-2 bg-surface rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              1
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Upload Documents
              </h2>
              <p className="text-xs text-text-label">
                Upload clinical notes, reports, and other medical documents for
                ingestion.
              </p>
            </div>
          </div>

          <FileDropZone
            onFilesAdded={handleFilesAdded}
            disabled={processingCount > 0}
          />
        </div>

        {/* Ingestion Configuration — 1 col */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              ⚙
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Ingestion Settings
              </h2>
              <p className="text-xs text-text-label">
                Configure how documents are processed.
              </p>
            </div>
          </div>

          {/* N-Value Control */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="n-value-slider"
                className="text-sm font-semibold text-text-body block mb-1"
              >
                Tree Branching Factor (N)
              </label>
              <p className="text-xs text-text-label mb-3">
                Controls the maximum number of children per node in the RAPTOR
                knowledge tree. Lower values create deeper, more specific trees.
                Higher values create broader, shallower trees.
              </p>

              <div className="flex items-center gap-4">
                <input
                  id="n-value-slider"
                  type="range"
                  min={2}
                  max={10}
                  value={nValue}
                  onChange={(e) => setNValue(parseInt(e.target.value))}
                  className="flex-1 h-2 bg-goal-selected-bg rounded-lg appearance-none cursor-pointer
                    accent-primary"
                />
                <div className="w-12 h-10 rounded-lg bg-goal-selected-bg border border-border flex items-center justify-center">
                  <span className="text-lg font-bold text-primary">
                    {nValue}
                  </span>
                </div>
              </div>

              {/* Scale labels */}
              <div className="flex justify-between mt-1.5 px-0.5">
                <span className="text-[10px] text-text-muted">
                  Deep & specific
                </span>
                <span className="text-[10px] text-text-muted">
                  Broad & shallow
                </span>
              </div>
            </div>

            {/* Presets */}
            <div>
              <p className="text-xs font-semibold text-text-label mb-2">
                Quick Presets
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Fine-grained", value: 3 },
                  { label: "Balanced", value: 5 },
                  { label: "Broad", value: 8 },
                ].map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => setNValue(preset.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                      nValue === preset.value
                        ? "bg-primary text-white shadow-sm"
                        : "bg-goal-selected-bg text-text-body hover:bg-primary/10"
                    }`}
                  >
                    {preset.label} (N={preset.value})
                  </button>
                ))}
              </div>
            </div>

            {/* Info box */}
            <div className="flex items-start gap-2 bg-steps-bg rounded-xl px-3 py-2.5 mt-2">
              <svg
                className="w-4 h-4 text-primary shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <p className="text-[11px] text-text-label leading-relaxed">
                N=5 works well for most clinical documents. Use lower values for
                very detailed reports, higher for broad overviews.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Document Library List */}
      <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              2
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Your Documents
              </h2>
              <p className="text-xs text-text-label">
                {readyCount} document{readyCount !== 1 ? "s" : ""} ready for
                analysis
                {processingCount > 0 && (
                  <span className="text-primary ml-1">
                    • {processingCount} processing
                  </span>
                )}
              </p>
            </div>
          </div>

          {documents.length > 0 && (
            <span className="text-xs text-text-muted bg-page-bg px-3 py-1.5 rounded-lg font-medium">
              {documents.length} total
            </span>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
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
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-goal-selected-bg flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-primary/50"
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
              Upload your first clinical document above to get started with
              AI-powered analysis.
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
                    hover:border-primary/30 transition-all group"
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
                        <span className="ml-2 text-primary">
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
                        <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                        <span className="text-xs text-primary font-medium">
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
        <div className="flex items-center gap-2.5 bg-goal-selected-bg rounded-xl px-4 py-3 mt-4">
          <svg
            className="w-5 h-5 text-primary shrink-0"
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
    </div>
  );
}

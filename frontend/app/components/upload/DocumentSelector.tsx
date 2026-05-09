"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { API_BASE_URL } from "../../lib/api";

// ── Types ─────────────────────────────────────────────────────────────────────

interface DocumentSummary {
  document_id: string;
  file_name: string | null;
  created_at: string;
}

interface DocumentSelectorProps {
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  disabled?: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getFileExt(name: string): string {
  return (name.split(".").pop() ?? "txt").toLowerCase();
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

// ── Component ─────────────────────────────────────────────────────────────────

export default function DocumentSelector({
  selectedIds,
  onSelectionChange,
  disabled = false,
}: DocumentSelectorProps) {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch documents from backend
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_BASE_URL}/documents`);
        if (!res.ok) throw new Error(`Failed: ${res.statusText}`);
        const data: DocumentSummary[] = await res.json();
        setDocuments(data);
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

  const toggleDocument = (docId: string) => {
    if (disabled) return;
    if (selectedIds.includes(docId)) {
      onSelectionChange(selectedIds.filter((id) => id !== docId));
    } else {
      onSelectionChange([...selectedIds, docId]);
    }
  };

  const selectAll = () => {
    if (disabled) return;
    onSelectionChange(documents.map((d) => d.document_id));
  };

  const clearAll = () => {
    if (disabled) return;
    onSelectionChange([]);
  };

  // ── Loading ─────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        <span className="ml-2 text-sm text-text-label">
          Loading documents...
        </span>
      </div>
    );
  }

  // ── Error ───────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="flex items-center gap-3 bg-severe-bg rounded-xl px-4 py-3">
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
    );
  }

  // ── Empty State ─────────────────────────────────────────────────────────────
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-goal-selected-bg flex items-center justify-center mb-3">
          <svg
            className="w-7 h-7 text-primary/50"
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
          No documents uploaded yet
        </p>
        <p className="text-xs text-text-label mt-1 mb-4 max-w-xs">
          Upload documents first before running analysis.
        </p>
        <Link
          href="/research/documents"
          className="px-5 py-2 rounded-lg bg-primary text-white text-sm font-semibold
            hover:bg-nav-blue transition-colors shadow-sm"
        >
          Go to Document Library
        </Link>
      </div>
    );
  }

  // ── Document List ───────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header with select/clear all */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-text-body">
          Available Documents ({documents.length})
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={selectAll}
            disabled={disabled}
            className="text-xs text-primary font-medium hover:underline transition-colors disabled:opacity-40"
          >
            Select all
          </button>
          <span className="text-text-muted text-xs">•</span>
          <button
            onClick={clearAll}
            disabled={disabled}
            className="text-xs text-primary font-medium hover:underline transition-colors disabled:opacity-40"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Selected count badge */}
      {selectedIds.length > 0 && (
        <div className="flex items-center gap-2 mb-3 bg-goal-selected-bg rounded-lg px-3 py-2">
          <svg
            className="w-4 h-4 text-primary"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span className="text-xs font-semibold text-primary">
            {selectedIds.length} document{selectedIds.length !== 1 ? "s" : ""}{" "}
            selected
          </span>
        </div>
      )}

      {/* Document cards */}
      <div className="flex flex-col gap-2 max-h-[400px] overflow-y-auto pr-1">
        {documents.map((doc) => {
          const isSelected = selectedIds.includes(doc.document_id);
          const ext = getFileExt(doc.file_name ?? doc.document_id);
          return (
            <button
              key={doc.document_id}
              type="button"
              disabled={disabled}
              onClick={() => toggleDocument(doc.document_id)}
              className={`
                flex items-center gap-3 rounded-xl border-2 px-4 py-3
                text-left transition-all duration-200 w-full
                ${
                  isSelected
                    ? "border-goal-selected-border bg-goal-selected-bg shadow-sm"
                    : "border-border bg-surface hover:border-primary/30"
                }
                ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
              `}
            >
              {/* Checkbox */}
              <div
                className={`
                  w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0
                  transition-all duration-200
                  ${isSelected ? "bg-primary border-primary" : "border-text-label/40 bg-surface"}
                `}
              >
                {isSelected && (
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
                )}
              </div>

              {/* File type icon */}
              <div
                className={`w-9 h-9 rounded-lg ${TYPE_COLORS[ext] || "bg-file-txt"} 
                  flex items-center justify-center text-white text-base shrink-0`}
              >
                {TYPE_ICONS[ext] || "📄"}
              </div>

              {/* Document info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-body truncate">
                  {doc.file_name ?? doc.document_id}
                </p>
                <p className="text-xs text-text-label mt-0.5">
                  {ext.toUpperCase()} • Uploaded {formatDate(doc.created_at)}
                </p>
              </div>

              {/* Ready badge */}
              <div className="flex items-center gap-1 shrink-0">
                <div className="w-2 h-2 rounded-full bg-status-green" />
                <span className="text-xs text-text-label">Ready</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

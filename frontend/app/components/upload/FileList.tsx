"use client";

import type { UploadedFile } from "../../research/upload/types";
import { formatSize } from "./UploadSummary";

// function formatSize(bytes: number): string {
//   if (bytes < 1024) return `${bytes} B`;
//   if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
//   return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
// }

function formatRecords(count: number | null): string {
  if (count === null) return "Scanning...";
  return `${count.toLocaleString()} records`;
}

const TYPE_COLORS: Record<string, string> = {
  PDF: "bg-file-pdf",
  DOCX: "bg-file-docx",
  TXT: "bg-file-txt",
  CSV: "bg-file-csv",
};

const TYPE_ICONS: Record<string, string> = {
  PDF: "📄",
  DOCX: "📝",
  TXT: "📃",
  CSV: "📊",
};

interface FileListProps {
  files: UploadedFile[];
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export default function FileList({ files, onRemove, onClearAll }: FileListProps) {
  if (files.length === 0) return null;

  return (
    <div className="mt-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-text-body">
          Uploaded Files ({files.length})
        </p>
        <button
          onClick={onClearAll}
          className="text-xs text-primary font-medium hover:underline transition-colors"
        >
          Clear all
        </button>
      </div>

      {/* File rows */}
      <div className="flex flex-col gap-2">
        {files.map((file) => (
          <div
            key={file.id}
            className="flex items-center gap-3 bg-surface rounded-xl border border-border px-4 py-3
              hover:border-primary/30 transition-all group"
          >
            {/* File type icon */}
            <div
              className={`w-10 h-10 rounded-lg ${TYPE_COLORS[file.type] || "bg-file-txt"} 
                flex items-center justify-center text-white text-lg shrink-0`}
            >
              {TYPE_ICONS[file.type] || "📄"}
            </div>

            {/* File info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-body truncate">
                {file.name}
              </p>
              <p className="text-xs text-text-label mt-0.5">
                {file.type} • {formatSize(file.sizeBytes)} •{" "}
                {formatRecords(file.recordCount)}
              </p>
            </div>

            {/* Status indicator */}
            <div className="flex items-center gap-2 shrink-0">
              {file.status === "uploading" || file.status === "processing" ? (
                <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
              ) : file.status === "ready" ? (
                <div className="w-5 h-5 rounded-full bg-status-green flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              ) : (
                <div className="w-5 h-5 rounded-full bg-severe flex items-center justify-center">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </div>
              )}

              {/* Remove button */}
              <button
                onClick={() => onRemove(file.id)}
                className="p-1 rounded-lg text-text-label hover:text-severe hover:bg-severe-bg
                  transition-all opacity-0 group-hover:opacity-100"
                aria-label={`Remove ${file.name}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

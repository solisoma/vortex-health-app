"use client";

import { useRef, useState, useCallback } from "react";
import type { FileType } from "../../research/upload/types";

const ACCEPTED_TYPES: Record<string, FileType> = {
  "application/pdf": "PDF",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "DOCX",
  "text/plain": "TXT",
};

const ACCEPTED_EXTENSIONS = ".pdf,.docx,.txt";
const MAX_SIZE_BYTES = 200 * 1024 * 1024; // 200 MB

interface FileDropZoneProps {
  onFilesAdded: (files: File[]) => void;
  disabled?: boolean;
}

export default function FileDropZone({
  onFilesAdded,
  disabled,
}: FileDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const validateAndEmit = useCallback(
    (rawFiles: FileList | null) => {
      if (!rawFiles) return;
      const valid: File[] = [];
      for (const file of Array.from(rawFiles)) {
        const ext = file.name.split(".").pop()?.toLowerCase();
        const typeMatch =
          ACCEPTED_TYPES[file.type] ||
          (ext && ["pdf", "docx", "txt"].includes(ext));
        if (!typeMatch) continue;
        if (file.size > MAX_SIZE_BYTES) continue;
        valid.push(file);
      }
      if (valid.length > 0) onFilesAdded(valid);
    },
    [onFilesAdded],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      if (disabled) return;
      validateAndEmit(e.dataTransfer.files);
    },
    [disabled, validateAndEmit],
  );

  return (
    <>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`
        relative flex flex-col items-center justify-center gap-3
        rounded-2xl border-2 border-dashed p-10 transition-all duration-200 cursor-pointer
        ${
          isDragOver
            ? "border-drop-zone-hover bg-goal-selected-bg scale-[1.01]"
            : "border-drop-zone-border bg-surface hover:border-primary/40"
        }
        ${disabled ? "opacity-50 pointer-events-none" : ""}
      `}
        onClick={() => inputRef.current?.click()}
      >
        {/* Cloud icon */}
        <div className="w-14 h-14 rounded-full bg-goal-selected-bg flex items-center justify-center">
          <svg
            className={`w-7 h-7 transition-colors ${isDragOver ? "text-primary" : "text-primary/60"}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>

        <div className="text-center">
          <p className="text-sm font-semibold text-text-body">
            Drag & Drop Files Here
          </p>
          <p className="text-xs text-text-label mt-1">or</p>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
          className="px-5 py-2 rounded-lg bg-primary text-white text-sm font-semibold
          hover:bg-nav-blue transition-colors shadow-sm"
        >
          Browse Files
        </button>

        <p className="text-xs text-text-label mt-1">
          Supported formats: PDF, DOCX, TXT
        </p>
        <p className="text-xs text-text-muted">Max file size: 200MB per file</p>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS}
          className="hidden"
          onChange={(e) => {
            validateAndEmit(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </>
  );
}

"use client";

import type { UploadedFile } from "../../research/upload/types";

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(0)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

interface UploadSummaryProps {
  files: UploadedFile[];
  isAnalyzing: boolean;
  canRun: boolean;
  onRunAnalysis: () => void;
}

export default function UploadSummary({
  files,
  isAnalyzing,
  canRun,
  onRunAnalysis,
}: UploadSummaryProps) {
  const readyFiles = files.filter((f) => f.status === "ready");
  const totalRecords = readyFiles.reduce(
    (sum, f) => sum + (f.recordCount ?? 0),
    0,
  );
  const totalSize = files.reduce((sum, f) => sum + f.sizeBytes, 0);
  const latestUpload = files.length > 0
    ? files.reduce((latest, f) =>
        f.uploadedAt > latest.uploadedAt ? f : latest,
      ).uploadedAt
    : null;

  return (
    <div className="bg-summary-bg rounded-2xl border border-border p-5 mt-6">
      <p className="text-sm font-bold text-text-body mb-4">Upload Summary</p>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 mb-5">
        {/* Files Uploaded */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-goal-selected-bg flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold text-text-strong">{files.length}</p>
            <p className="text-xs text-text-label">Files Uploaded</p>
          </div>
        </div>

        {/* Total Records */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-goal-selected-bg flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold text-text-strong">
              {totalRecords.toLocaleString()}
            </p>
            <p className="text-xs text-text-label">Total Records</p>
          </div>
        </div>

        {/* Total Size */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-goal-selected-bg flex items-center justify-center">
            <svg className="w-4.5 h-4.5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold text-text-strong">{formatSize(totalSize)}</p>
            <p className="text-xs text-text-label">Total Size</p>
          </div>
        </div>

        {/* Uploaded On */}
        {latestUpload && (
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-goal-selected-bg flex items-center justify-center">
              <svg className="w-4.5 h-4.5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-lg font-bold text-text-strong">{formatDate(latestUpload)}</p>
              <p className="text-xs text-text-label">Uploaded On</p>
            </div>
          </div>
        )}

        {/* Security badge */}
        <div className="flex items-center gap-2.5 ml-auto bg-goal-selected-bg rounded-xl px-4 py-2.5">
          <svg className="w-5 h-5 text-primary shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
          <div>
            <p className="text-xs font-bold text-text-body">Your data is secure</p>
            <p className="text-[11px] text-text-label leading-tight">
              All files are encrypted and processed<br />in a HIPAA-compliant environment.
            </p>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="flex items-center justify-end gap-3">
        <button
          id="run-analysis-btn"
          onClick={onRunAnalysis}
          disabled={!canRun || isAnalyzing}
          className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-severe text-white text-sm font-bold
            shadow-lg shadow-severe/25 hover:bg-red-700 active:scale-[0.97]
            transition-all duration-200
            disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
        >
          {isAnalyzing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Running Analysis...
            </>
          ) : (
            <>
              Run AI Analysis
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </>
          )}
        </button>
      </div>
      {!isAnalyzing && (
        <p className="text-[11px] text-text-muted text-right mt-1.5">
          This may take a few minutes
        </p>
      )}
    </div>
  );
}

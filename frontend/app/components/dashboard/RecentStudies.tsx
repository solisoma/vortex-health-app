"use client";

import Link from "next/link";

interface ResearchHistoryItem {
  id: number;
  query_text: string;
  document_ids: string[];
  created_at: string;
}

interface RecentStudiesProps {
  studies: ResearchHistoryItem[];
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

function truncate(text: string, len: number): string {
  return text.length > len ? text.slice(0, len) + "…" : text;
}

export default function RecentStudies({ studies }: RecentStudiesProps) {
  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm flex-1">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="text-sm font-bold text-text-strong">Recent Studies</h3>
        <Link
          href="/research/studies"
          className="text-xs font-medium text-primary hover:underline"
        >
          View all
        </Link>
      </div>

      {/* Empty state */}
      {studies.length === 0 && (
        <div className="px-5 pb-5 flex flex-col items-center text-center py-8">
          <div className="w-12 h-12 rounded-xl bg-goal-selected-bg flex items-center justify-center mb-3">
            <svg
              className="w-6 h-6 text-primary/40"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </div>
          <p className="text-sm font-semibold text-text-body">No studies yet</p>
          <p className="text-xs text-text-label mt-1">
            Run your first analysis from the{" "}
            <Link
              href="/research/upload"
              className="text-primary font-semibold hover:underline"
            >
              Analyze page
            </Link>
          </p>
        </div>
      )}

      {/* Study rows */}
      {studies.length > 0 && (
        <div className="px-5 pb-5 flex flex-col gap-2.5">
          {studies.map((study) => (
            <Link
              key={study.id}
              href="/research/studies"
              className="flex items-center gap-3 p-3 rounded-xl border border-border 
                hover:border-primary/20 hover:shadow-sm transition-all group"
            >
              {/* Icon */}
              <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm shrink-0">
                🔬
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text-body truncate group-hover:text-primary transition-colors">
                  {truncate(study.query_text, 50)}
                </p>
                <p className="text-[11px] text-text-label">
                  {study.document_ids.length} doc
                  {study.document_ids.length !== 1 ? "s" : ""} •{" "}
                  {formatDate(study.created_at)}
                </p>
              </div>

              {/* Arrow */}
              <svg
                className="w-4 h-4 text-text-label group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

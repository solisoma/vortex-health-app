"use client";

import { useState } from "react";
import type { ResearchHistoryItem } from "../../research/studies/api";

interface ResearchHistoryListProps {
  items: ResearchHistoryItem[];
  activeSessionId: number | null;
  onSelectSession: (id: number) => void;
  onDeleteSession: (id: number) => void;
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

function truncate(text: string, maxLen: number): string {
  return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
}

export default function ResearchHistoryList({
  items,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
}: ResearchHistoryListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  if (items.length === 0) return null;

  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5 mt-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-sm">
            📋
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-strong">
              Previous Studies
            </h3>
            <p className="text-xs text-text-label">
              {items.length} research session{items.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin">
        {items.map((item) => {
          const isActive = item.id === activeSessionId;
          const isConfirming = item.id === confirmDeleteId;

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelectSession(item.id)}
              onKeyDown={(e) => e.key === "Enter" && onSelectSession(item.id)}
              className={`relative group flex-shrink-0 w-64 text-left rounded-xl border px-4 py-3 cursor-pointer
                transition-all duration-200 hover:shadow-md
                ${
                  isActive
                    ? "border-primary bg-goal-selected-bg shadow-sm"
                    : "border-border bg-page-bg hover:border-primary/30"
                }`}
            >
              {/* Active indicator */}
              {isActive && (
                <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary animate-pulse" />
              )}

              {/* Query text */}
              <p
                className={`text-sm font-semibold leading-snug mb-1.5 ${
                  isActive ? "text-primary" : "text-text-body"
                }`}
              >
                {truncate(item.query_text, 60)}
              </p>

              {/* Meta */}
              <div className="flex items-center gap-2 text-[11px] text-text-label">
                <span className="flex items-center gap-1">
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  {item.document_ids.length} doc
                  {item.document_ids.length !== 1 ? "s" : ""}
                </span>
                <span>•</span>
                <span>{formatDate(item.created_at)}</span>
              </div>

              {/* Delete button */}
              <div
                className={`absolute top-2 right-2 ${isActive ? "right-5" : ""}`}
                onClick={(e) => e.stopPropagation()}
              >
                {isConfirming ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        onDeleteSession(item.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-severe text-white hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-page-bg text-text-label hover:bg-border transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="p-1 rounded-lg text-severe hover:bg-severe-bg transition-all"
                    aria-label={`Delete session ${item.id}`}
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

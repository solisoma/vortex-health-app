"use client";

import { useState, useEffect, useCallback } from "react";
import {
  fetchResearchHistory,
  fetchResearchSession,
  fetchSchema,
  deleteResearchSession,
  type ResearchHistoryItem,
  type ResearchSession,
} from "./api";

import NarrativeSummary from "../../components/findings/NarrativeSummary";
import ResearchHistoryList from "../../components/findings/ResearchHistoryList";
import DynamicDataTable from "../../components/findings/DynamicDataTable";
import ResearchChart from "../../components/findings/ResearchChart";
import ExportActions, {
  exportCSV,
  exportJSON,
  exportSummaryTxt,
} from "../../components/findings/ExportActions";
import NextSteps from "../../components/findings/NextSteps";
import RaptorTreeView from "../../components/findings/RaptorTreeView";

// Page Component

export default function FindingsPage() {
  // History list
  const [history, setHistory] = useState<ResearchHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  // Active session
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [session, setSession] = useState<ResearchSession | null>(null);
  const [schema, setSchema] = useState<string[]>([]);
  const [isLoadingSession, setIsLoadingSession] = useState(false);

  // Error
  const [error, setError] = useState<string | null>(null);

  // Fetch research history on mount
  useEffect(() => {
    async function load() {
      try {
        const items = await fetchResearchHistory();
        setHistory(items);
        // Auto-select the most recent session
        if (items.length > 0) {
          setActiveSessionId(items[0].id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load history");
      } finally {
        setIsLoadingHistory(false);
      }
    }
    load();
  }, []);

  // Fetch session data when activeSessionId changes
  useEffect(() => {
    if (activeSessionId === null) {
      setSession(null);
      setSchema([]);
      return;
    }

    async function loadSession() {
      setIsLoadingSession(true);
      setError(null);
      try {
        const [sessionData, schemaData] = await Promise.all([
          fetchResearchSession(activeSessionId!),
          fetchSchema(activeSessionId!),
        ]);
        setSession(sessionData);
        setSchema(schemaData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load session");
      } finally {
        setIsLoadingSession(false);
      }
    }
    loadSession();
  }, [activeSessionId]);

  // Handle delete
  const handleDelete = useCallback(
    async (id: number) => {
      try {
        await deleteResearchSession(id);
        setHistory((prev) => prev.filter((h) => h.id !== id));
        if (activeSessionId === id) {
          const remaining = history.filter((h) => h.id !== id);
          setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to delete session",
        );
      }
    },
    [activeSessionId, history],
  );

  // Derive display data from session
  const resultData = session?.result_data;
  const narrativeSummary = resultData?.narrative_summary ?? "";
  const dataTable = resultData?.data_table ?? [];
  const chart = resultData?.chart ?? null;
  const citations = resultData?.all_citations ?? [];

  const stats = {
    documentsAnalyzed: session?.document_ids.length ?? 0,
    patientsExtracted: dataTable.length,
    findingsExtracted: citations.length,
    extractionConfidence: dataTable.length > 0 ? 95 : 0,
  };

  const analysisDate = session
    ? new Date(session.created_at).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  // ── Full-page loading
  if (isLoadingHistory) {
    return (
      <div className="max-w-7xl mx-auto flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-text-label">Loading research studies…</p>
        </div>
      </div>
    );
  }

  // ── Empty state — no research sessions yet
  if (history.length === 0) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-strong">
            AI Research Findings
          </h1>
          <p className="text-sm text-text-label mt-0.5">
            No research studies found yet.
          </p>
        </div>
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-12 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-goal-selected-bg flex items-center justify-center mb-5">
            <svg
              className="w-10 h-10 text-primary/40"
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
          <h2 className="text-lg font-bold text-text-strong mb-1">
            No studies yet
          </h2>
          <p className="text-sm text-text-label max-w-md">
            Run your first research query from the{" "}
            <a
              href="/research/upload"
              className="text-primary font-semibold hover:underline"
            >
              Analyze page
            </a>{" "}
            to see AI-generated findings here.
          </p>
        </div>
      </div>
    );
  }

  //  Main view
  return (
    <div className="max-w-7xl mx-auto">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-strong">
            AI Research Findings
          </h1>
          <p className="text-sm text-text-label mt-0.5">
            {session ? (
              <>Analysis complete &nbsp;◉&nbsp; {analysisDate}</>
            ) : (
              "Select a study to view findings"
            )}
          </p>
        </div>
        {session && (
          <div className="relative group">
            <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-nav-blue transition-colors shadow-sm">
              Export Results
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <div className="absolute right-0 top-full mt-1 w-44 bg-white border border-border rounded-xl shadow-xl py-1.5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
              <button
                onClick={() => exportCSV(resultData!, activeSessionId!)}
                disabled={!resultData?.data_table?.length}
                className="w-full px-4 py-2 text-left text-xs font-semibold text-text-body hover:bg-page-bg flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                📄 Export CSV
              </button>
              <button
                onClick={() => exportJSON(resultData!, activeSessionId!)}
                className="w-full px-4 py-2 text-left text-xs font-semibold text-text-body hover:bg-page-bg flex items-center gap-2"
              >
                📊 Export JSON
              </button>
              <button
                onClick={() => exportSummaryTxt(resultData!, session.query_text, activeSessionId!)}
                className="w-full px-4 py-2 text-left text-xs font-semibold text-text-body hover:bg-page-bg flex items-center gap-2"
              >
                📋 Export Report
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Error */}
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

      {/* Narrative Summary — always show when session is loaded */}
      {session && !isLoadingSession && (
        <NarrativeSummary summary={narrativeSummary} stats={stats} />
      )}

      {/* Session loading spinner */}
      {isLoadingSession && (
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-12 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-7 h-7 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            <p className="text-sm text-text-label">Loading session data…</p>
          </div>
        </div>
      )}

      {/* Previous Studies — always shown below narrative */}
      <ResearchHistoryList
        items={history}
        activeSessionId={activeSessionId}
        onSelectSession={setActiveSessionId}
        onDeleteSession={handleDelete}
      />

      {/* Main content — only when session is loaded */}
      {session && !isLoadingSession && (
        <>
          {/* Query context */}
          <div className="bg-surface rounded-2xl border border-border shadow-sm p-4 mt-6">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-goal-selected-bg flex items-center justify-center shrink-0">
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
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                  />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-text-label uppercase tracking-wider mb-1">
                  Research Query
                </p>
                <p className="text-sm text-text-body leading-relaxed">
                  {session.query_text}
                </p>
                <p className="text-xs text-text-muted mt-1.5">
                  Analyzed {session.document_ids.length} document
                  {session.document_ids.length !== 1 ? "s" : ""}
                </p>
              </div>
            </div>
          </div>

          {/* Two columns: Table + Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 mt-6">
            {/* Left — dynamic data table */}
            <DynamicDataTable rows={dataTable} schema={schema} />

            {/* Right — chart + RAPTOR tree + citations */}
            <div className="flex flex-col gap-4">
              {chart && <ResearchChart chart={chart} />}
              <RaptorTreeView resultData={resultData} />

              {/* Citations card */}
              {citations.length > 0 && (
                <div className="bg-surface rounded-2xl border border-border shadow-sm p-5">
                  <h3 className="text-sm font-bold text-text-strong mb-3">
                    Citations ({citations.length})
                  </h3>
                  <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
                    {citations.map((c, i) => (
                      <div
                        key={i}
                        className="bg-page-bg rounded-lg px-3 py-2.5 border border-border/50"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold text-primary bg-goal-selected-bg px-1.5 py-0.5 rounded">
                            p.{c.page_number}
                          </span>
                          <span className="text-[11px] font-semibold text-text-body truncate">
                            {c.document_id}
                          </span>
                        </div>
                        <p className="text-xs text-text-label leading-relaxed italic">
                          &ldquo;{c.exact_quote}&rdquo;
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom — Export + Next Steps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <ExportActions
              sessionId={activeSessionId}
              resultData={resultData}
              queryText={session.query_text}
            />
            <NextSteps />
          </div>
        </>
      )}
    </div>
  );
}

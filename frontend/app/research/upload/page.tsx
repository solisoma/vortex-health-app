"use client";

import { useState, useCallback, useEffect } from "react";


import { useBackgroundTasks } from "../../context/background-tasks";
import DocumentSelector from "../../components/upload/DocumentSelector";

const MAX_CHARS = 800;

const QUERY_TEMPLATES = [
  { icon: "🛡️", label: "Adverse Events", query: "Identify and summarize all adverse events, side effects, and safety signals mentioned in the documents." },
  { icon: "📊", label: "Treatment Comparison", query: "Compare treatment outcomes, efficacy, and safety profiles across different treatments or drugs mentioned." },
  { icon: "📈", label: "Disease Progression", query: "Analyze disease progression patterns, stages, and temporal changes described in the documents." },
  { icon: "🔬", label: "Trial Cohort", query: "Identify patient populations eligible for clinical trials based on inclusion/exclusion criteria in the documents." },
  { icon: "🧬", label: "Natural History", query: "Study the natural progression of diseases described, including onset, course, and outcomes." },
];

export default function AnalyzePage() {
  const { startAnalysis } = useBackgroundTasks();
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [launched, setLaunched] = useState(false);

  const handleRunAnalysis = useCallback(() => {
    const trimmed = query.trim();
    if (!trimmed || selectedDocIds.length === 0) return;
    startAnalysis(trimmed, selectedDocIds);
    setLaunched(true);
  }, [query, selectedDocIds, startAnalysis]);

  // Reset "Starting…" feedback after 2s so the button becomes usable again
  useEffect(() => {
    if (!launched) return;
    const t = setTimeout(() => setLaunched(false), 2000);
    return () => clearTimeout(t);
  }, [launched]);

  const canRun = selectedDocIds.length > 0 && query.trim().length > 0 && !launched;
  const charCount = query.length;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-strong">
          Analyze Documents
        </h1>
        <p className="text-sm text-text-label mt-1">
          Select documents and ask any research question — or pick a template to
          get started.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Step 1 — Document selector */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              1
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Select Documents
              </h2>
              <p className="text-xs text-text-label">
                Choose which documents to include in the analysis.
              </p>
            </div>
          </div>
          <DocumentSelector
            selectedIds={selectedDocIds}
            onSelectionChange={setSelectedDocIds}
            disabled={launched}
          />
        </div>

        {/* Step 2 — Research query */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              2
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Research Query
              </h2>
              <p className="text-xs text-text-label">
                Ask anything — or pick a template to pre-fill.
              </p>
            </div>
          </div>

          {/* Template pills */}
          <div className="flex flex-wrap gap-2 mb-4">
            {QUERY_TEMPLATES.map((t) => (
              <button
                key={t.label}
                onClick={() => setQuery(t.query)}
                disabled={launched}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border
                  bg-page-bg text-xs font-medium text-text-body
                  hover:border-primary/40 hover:bg-goal-selected-bg hover:text-primary
                  transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>

          {/* Free-text area */}
          <div className="relative flex-1">
            <textarea
              value={query}
              onChange={(e) => {
                if (e.target.value.length <= MAX_CHARS)
                  setQuery(e.target.value);
              }}
              disabled={launched}
              placeholder="e.g. Find all patients who experienced hepatotoxicity after 90 days of treatment, and extract their age, dose, and outcome."
              rows={5}
              className="w-full h-full min-h-35 rounded-xl border border-border bg-surface px-4 py-3
                text-sm text-text-body placeholder:text-text-label resize-none
                focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40
                transition-all disabled:opacity-60"
            />
            <span
              className={`absolute bottom-3 right-3 text-xs font-medium transition-colors ${
                charCount > MAX_CHARS * 0.9 ? "text-severe" : "text-text-muted"
              }`}
            >
              {charCount}/{MAX_CHARS}
            </span>
          </div>

          <div className="flex items-start gap-2 mt-2.5 px-1">
            <span className="text-primary text-sm shrink-0">✦</span>
            <p className="text-xs text-text-label leading-relaxed">
              Be specific — mention drugs, symptoms, conditions, time ranges, or
              patient attributes for best results.
            </p>
          </div>
        </div>
      </div>

      {/* Run CTA */}
      <div className="flex items-center justify-between mt-6">
        <div className="flex items-center gap-2 text-xs text-text-muted">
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
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>
            {selectedDocIds.length} document
            {selectedDocIds.length !== 1 ? "s" : ""} selected
            {query.trim()
              ? ` • "${query.trim().slice(0, 40)}${query.trim().length > 40 ? "…" : ""}"`
              : ""}
          </span>
        </div>

        <button
          id="run-analysis-btn"
          onClick={handleRunAnalysis}
          disabled={!canRun}
          className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-primary text-white text-sm font-bold
            shadow-lg shadow-nav-blue/25 hover:bg-nav-blue active:scale-[0.97]
            transition-all duration-200
            disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
        >
          {launched ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Starting…
            </>
          ) : (
            <>
              Run AI Analysis
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </>
          )}
        </button>
      </div>

      {!launched && (
        <p className="text-[11px] text-text-muted text-right mt-1.5">
          Analysis runs in the background — you can freely navigate while it
          processes
        </p>
      )}
    </div>
  );
}

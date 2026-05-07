"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { AnalysisGoal } from "./types";
import { runQuery } from "./api";

import DocumentSelector from "../../components/upload/DocumentSelector";
import AnalysisGoalPicker from "../../components/upload/AnalysisGoalPicker";
import CustomQueryInput from "../../components/upload/CustomQueryInput";

// ── Goal → query text mapping

const GOAL_QUERIES: Record<AnalysisGoal, string> = {
  adverse_event:
    "Identify and summarize all adverse events, side effects, and safety signals mentioned in the documents.",
  treatment_comparison:
    "Compare treatment outcomes, efficacy, and safety profiles across different treatments or drugs mentioned.",
  disease_progression:
    "Analyze disease progression patterns, stages, and temporal changes described in the documents.",
  clinical_trial_cohort:
    "Identify patient populations eligible for clinical trials based on inclusion/exclusion criteria in the documents.",
  natural_history:
    "Study the natural progression of diseases described, including onset, course, and outcomes.",
  custom_analysis: "", // will use customQuery instead
};

// ── Page Component

export default function AnalyzePage() {
  const router = useRouter();
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [selectedGoal, setSelectedGoal] = useState<AnalysisGoal | null>(null);
  const [customQuery, setCustomQuery] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [streamEvents, setStreamEvents] = useState<
    { type: string; text: string }[]
  >([]);

  // Build the final query string
  const buildQuery = useCallback((): string => {
    if (!selectedGoal) return "";
    if (selectedGoal === "custom_analysis") {
      return customQuery || "Analyze the provided documents.";
    }
    const base = GOAL_QUERIES[selectedGoal];
    return customQuery ? `${base}\n\nAdditional context: ${customQuery}` : base;
  }, [selectedGoal, customQuery]);

  // Run analysis via POST /query
  const handleRunAnalysis = useCallback(async () => {
    if (!selectedGoal || selectedDocIds.length === 0) return;

    setIsAnalyzing(true);
    setStreamEvents([]);

    const query = buildQuery();
    console.log(query,"ryye");
    

    try {
      const stream = runQuery({
        query,
        document_ids: selectedDocIds,
      });

      for await (const event of stream) {
        const text =
          typeof event.data === "string"
            ? event.data
            : (event.data as Record<string, unknown>).message as string ??
              (event.data as Record<string, unknown>).content as string ??
              JSON.stringify(event.data);

        setStreamEvents((prev) => [...prev, { type: event.type, text }]);

        // If we get a final result, navigate to studies page
        if (event.type === "result") {
          setIsAnalyzing(false);
          router.push("/research/studies");
          return;
        }
      }
    } catch (err) {
      setStreamEvents((prev) => [
        ...prev,
        {
          type: "error",
          text: err instanceof Error ? err.message : "Analysis failed",
        },
      ]);
    } finally {
      setIsAnalyzing(false);
    }
  }, [selectedGoal, selectedDocIds, buildQuery, router]);

  const canRun =
    selectedDocIds.length > 0 && selectedGoal !== null && !isAnalyzing;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-strong">
          Analyze Documents
        </h1>
        <p className="text-sm text-text-label mt-1">
          Select documents and configure AI-powered analysis
        </p>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Select Documents */}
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
            disabled={isAnalyzing}
          />
        </div>

        {/* Right Column: Analysis Configuration */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              2
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Analysis Configuration
              </h2>
              <p className="text-xs text-text-label">
                Choose what you want the AI to extract and analyze.
              </p>
            </div>
          </div>

          <AnalysisGoalPicker
            selected={selectedGoal}
            onSelect={setSelectedGoal}
          />
        </div>
      </div>

      {/* Full-width: Custom Research Query */}
      <div className="bg-surface rounded-2xl border border-border shadow-sm p-6 mt-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
            3
          </div>
          <div>
            <h2 className="text-base font-bold text-text-strong">
              Custom Research Query{" "}
              <span className="text-sm font-normal text-text-label">
                (Optional)
              </span>
            </h2>
          </div>
        </div>

        <CustomQueryInput value={customQuery} onChange={setCustomQuery} />
      </div>

      {/* Live Analysis Stream (visible during analysis) */}
      {streamEvents.length > 0 && (
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6 mt-6">
          <div className="flex items-center gap-2 mb-4">
            {isAnalyzing && (
              <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
            )}
            <h2 className="text-sm font-bold text-text-strong">
              {isAnalyzing ? "Analysis in Progress..." : "Analysis Complete"}
            </h2>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {streamEvents.map((ev, i) => (
              <div
                key={i}
                className={`flex items-start gap-2 text-xs px-3 py-2 rounded-lg ${
                  ev.type === "thought"
                    ? "bg-goal-selected-bg text-primary"
                    : ev.type === "action"
                      ? "bg-icon-circle-amber/30 text-text-body"
                      : ev.type === "error"
                        ? "bg-severe-bg text-severe"
                        : "bg-success-bg text-success"
                }`}
              >
                <span className="font-bold uppercase shrink-0 w-16">
                  {ev.type}
                </span>
                <span className="break-words">{ev.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Run Analysis CTA */}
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
            {selectedGoal ? ` • ${selectedGoal.replace(/_/g, " ")}` : ""}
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
          {isAnalyzing ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Running Analysis...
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

      {!isAnalyzing && (
        <p className="text-[11px] text-text-muted text-right mt-1.5">
          This may take a few minutes depending on document size
        </p>
      )}
    </div>
  );
}

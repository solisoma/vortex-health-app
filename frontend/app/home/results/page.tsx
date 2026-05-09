"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { BackHeader } from "../../components/AppHeader";
import {
  diagnosePatient,
  type DiagnosisResponse,
  type PossibleCondition,
  type Recommendation,
} from "../api";

//  Helpers 

interface StreamEvent {
  type: "thought" | "action";
  text: string;
}

const SEVERITY_CONFIG: Record<
  string,
  { bg: string; badge: string; icon: string; emoji: string }
> = {
  EMERGENCY: {
    bg: "bg-severe-bg",
    badge: "bg-severe text-white",
    icon: "🚨",
    emoji: "🚑",
  },
  URGENT: {
    bg: "bg-severe-bg",
    badge: "bg-severe text-white",
    icon: "⚠️",
    emoji: "🏥",
  },
  MODERATE: {
    bg: "bg-warning-bg",
    badge: "bg-accent text-white",
    icon: "⚠️",
    emoji: "🩺",
  },
  MILD: {
    bg: "bg-steps-bg",
    badge: "bg-status-green text-white",
    icon: "ℹ️",
    emoji: "💊",
  },
  NONE: {
    bg: "bg-steps-bg",
    badge: "bg-status-green text-white",
    icon: "✅",
    emoji: "👍",
  },
};

const CONDITION_ICONS: Record<string, { emoji: string; bg: string }> = {
  LIKELY: { emoji: "🔴", bg: "#FEF3C7" },
  POSSIBLE: { emoji: "🟡", bg: "#DBEAFE" },
  UNLIKELY: { emoji: "⚪", bg: "#F3F4F6" },
};

function ConditionBar({
  pct,
  likelihood,
}: {
  pct: number;
  likelihood: string;
}) {
  return (
    <div className="mt-2 w-full h-1.5 bg-border rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-700 ${
          likelihood === "LIKELY" ? "bg-nav-blue" : "bg-text-label"
        }`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

//  Page Component ─

export default function ResultsPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [streamEvents, setStreamEvents] = useState<StreamEvent[]>([]);
  const [result, setResult] = useState<DiagnosisResponse | null>(null);
  const [patientName, setPatientName] = useState("Patient");
  const [symptoms, setSymptoms] = useState("");
  const hasFired = useRef(false);

  useEffect(() => {
    if (hasFired.current) return;
    hasFired.current = true;

    // Read data from sessionStorage
    const name = sessionStorage.getItem("patientName") || "Patient";
    const symp = sessionStorage.getItem("symptoms") || "";
    const docIds = JSON.parse(
      sessionStorage.getItem("selectedDocIds") || "[]",
    );

    setPatientName(name);
    setSymptoms(symp);

    if (!symp) {
      setError("No symptoms provided. Please go back and enter symptoms.");
      setIsLoading(false);
      return;
    }

    // Call the backend
    (async () => {
      try {
        const stream = diagnosePatient({
          patient_name: name,
          symptoms: symp,
          document_ids: docIds,
        });

        for await (const event of stream) {
          if (event.type === "thought") {
            const text =
              typeof event.data === "string"
                ? event.data
                : (event.data as Record<string, unknown>).message as string ??
                  "Thinking...";
            setStreamEvents((prev) => [
              ...prev,
              { type: "thought", text },
            ]);
          } else if (event.type === "action") {
            const text =
              typeof event.data === "string"
                ? event.data
                : (event.data as Record<string, unknown>).message as string ??
                  "Searching...";
            setStreamEvents((prev) => [
              ...prev,
              { type: "action", text },
            ]);
          } else if (event.type === "result") {
            const data = event.data as unknown as DiagnosisResponse;
            setResult(data);
          }
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Diagnosis failed",
        );
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const now = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const severity = result
    ? SEVERITY_CONFIG[result.severity] || SEVERITY_CONFIG.MODERATE
    : null;

  //  Loading / Streaming State 
  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-page-bg">
        <BackHeader title="Analyzing Patient" />
        <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8 items-center justify-center">
          <div className="w-full max-w-md">
            {/* Spinner */}
            <div className="flex flex-col items-center mb-8">
              <div className="w-16 h-16 rounded-full border-4 border-nav-blue/20 border-t-nav-blue animate-spin mb-4" />
              <p className="text-sm font-semibold text-primary">
                AI is analyzing...
              </p>
              <p className="text-xs text-text-label mt-1">
                {patientName} • {symptoms}
              </p>
            </div>

            {/* Stream log */}
            {streamEvents.length > 0 && (
              <div className="bg-surface rounded-2xl border border-border shadow-sm p-4">
                <p className="text-xs font-bold text-text-label uppercase tracking-wider mb-3">
                  AI Reasoning
                </p>
                <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto">
                  {streamEvents.map((evt, i) => (
                    <div key={i} className="flex items-start gap-2.5">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5 ${
                          evt.type === "thought"
                            ? "bg-nav-blue/10 text-nav-blue"
                            : "bg-accent/10 text-accent"
                        }`}
                      >
                        {evt.type === "thought" ? "💭" : "🔍"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-text-label uppercase font-semibold tracking-wider">
                          {evt.type}
                        </p>
                        <p className="text-sm text-text-body mt-0.5">
                          {evt.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  //  Error State 
  if (error) {
    return (
      <div className="flex flex-col min-h-screen bg-page-bg">
        <BackHeader title="Diagnosis Error" />
        <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8 items-center justify-center">
          <div className="bg-severe-bg rounded-2xl border border-severe/20 p-6 text-center max-w-md">
            <div className="w-14 h-14 rounded-full bg-severe/10 flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl">⚠️</span>
            </div>
            <p className="text-sm font-bold text-severe mb-1">
              Diagnosis Failed
            </p>
            <p className="text-xs text-text-label mb-4">{error}</p>
            <button
              onClick={() => router.push("/home")}
              className="px-6 py-2.5 rounded-xl bg-btn-blue text-white text-sm font-semibold hover:bg-nav-blue transition-colors"
            >
              Back to Home
            </button>
          </div>
        </main>
      </div>
    );
  }

  //  Results 
  if (!result) return null;

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <BackHeader title="Assessment Results" />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8 gap-4">
        {/* Assessment Complete Banner */}
        <div className="mt-4 bg-green-100 border border-green-200 rounded-2xl px-4 py-3.5 flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-green-500 flex items-center justify-center text-white text-lg shrink-0">
            ✓
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="font-bold text-primary text-sm">
                Assessment Complete
              </p>
              <p className="text-xs text-text-chip">{now}</p>
            </div>
            <p className="text-xs text-text-label mt-0.5">
              Patient: {patientName} • Symptoms: {symptoms}
            </p>
          </div>
        </div>

        {/* Possible Conditions */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">🩺</span>
            <div>
              <p className="text-sm font-bold text-primary">
                Possible Conditions
              </p>
              <p className="text-xs text-text-label">
                AI-generated guidance, not a diagnosis
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {result.possible_conditions.map(
              (c: PossibleCondition, i: number) => {
                const icon =
                  CONDITION_ICONS[c.likelihood] || CONDITION_ICONS.POSSIBLE;
                // Normalize: backend may return 0-1 or 0-100
                const pct = c.probability <= 1 ? c.probability * 100 : c.probability;
                return (
                  <div key={c.name}>
                    {i > 0 && <div className="h-px bg-border mb-3" />}
                    <div className="flex items-start gap-3">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0"
                        style={{ background: icon.bg }}
                      >
                        {icon.emoji}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-primary text-sm">
                            {c.name}
                          </p>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                                c.likelihood === "LIKELY"
                                  ? "bg-likely-bg text-white"
                                  : c.likelihood === "POSSIBLE"
                                    ? "bg-possible-bg text-possible-text"
                                    : "bg-border text-text-label"
                              }`}
                            >
                              {c.likelihood}
                            </span>
                            <span className="text-base font-bold text-primary">
                              {Math.round(pct)}%
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-text-label mt-0.5">
                          {c.context_note}
                        </p>
                        <p className="text-xs text-text-chip mt-1">
                          <span className="font-semibold">Why: </span>
                          {c.reasoning}
                        </p>
                        <ConditionBar
                          pct={pct}
                          likelihood={c.likelihood}
                        />
                      </div>
                    </div>
                  </div>
                );
              },
            )}
            {result.possible_conditions.length === 0 && (
              <p className="text-sm text-text-label text-center py-4">
                No specific conditions identified.
              </p>
            )}
          </div>
        </div>

        {/* Severity Assessment */}
        {severity && (
          <div className="bg-surface rounded-2xl border border-border shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">❤️‍🔥</span>
              <p className="text-sm font-bold text-primary">
                Severity Assessment
              </p>
            </div>
            <div
              className={`${severity.bg} rounded-xl px-4 py-3.5 flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 ${severity.badge}`}
                >
                  {severity.icon} {result.severity}
                </span>
                <div>
                  <p className="font-semibold text-primary text-sm">
                    {result.severity_action}
                  </p>
                  <p className="text-xs text-text-label mt-0.5">
                    {result.severity_note}
                  </p>
                </div>
              </div>
              <span className="text-2xl shrink-0">{severity.emoji}</span>
            </div>
          </div>
        )}

        {/* Recommended Next Steps */}
        {result.recommendations.length > 0 && (
          <div className="bg-steps-bg rounded-2xl border border-border shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">📋</span>
              <p className="text-sm font-bold text-primary">
                Recommended Next Steps
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {result.recommendations.map(
                (step: Recommendation, i: number) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-icon-circle-blue flex items-center justify-center text-base shrink-0">
                      {
                        ["🧪", "💧", "🏥", "💊", "📋", "🩺", "📝", "🔬"][
                          i % 8
                        ]
                      }
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-primary">
                        {step.title}
                      </p>
                      <p className="text-xs text-text-label mt-0.5 leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        )}

        {/* AI Reasoning Log (collapsible) */}
        {streamEvents.length > 0 && (
          <details className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
            <summary className="px-4 py-3.5 cursor-pointer text-sm font-semibold text-primary flex items-center gap-2">
              <span>🤖</span> AI Reasoning Log ({streamEvents.length} steps)
            </summary>
            <div className="px-4 pb-4 border-t border-border">
              <div className="flex flex-col gap-2 mt-3">
                {streamEvents.map((evt, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded font-mono shrink-0 ${
                        evt.type === "thought"
                          ? "bg-nav-blue/10 text-nav-blue"
                          : "bg-accent/10 text-accent"
                      }`}
                    >
                      {evt.type}
                    </span>
                    <p className="text-xs text-text-body">{evt.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </details>
        )}

        {/* Disclaimer */}
        <div className="bg-warning-bg border border-accent/20 rounded-2xl px-4 py-3.5 flex items-start gap-3">
          <span className="text-accent text-lg shrink-0">🛡️</span>
          <p className="text-xs text-text-chip leading-relaxed">
            <span className="font-bold text-text-chip">Important:</span> This
            is AI guidance only and not a medical diagnosis. Clinical judgment
            should be used.
          </p>
        </div>

        {/* CTA buttons */}
        <div className="flex gap-3 pt-1 pb-2">
          <button className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-nav-blue text-nav-blue text-sm font-semibold hover:bg-possible-bg transition-colors">
            <span>💾</span> Save Case
          </button>
          <button
            onClick={() => router.push("/home")}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-btn-blue text-white text-sm font-semibold hover:bg-nav-blue transition-colors"
          >
            <span>➕</span> New Assessment
          </button>
        </div>
      </main>
    </div>
  );
}

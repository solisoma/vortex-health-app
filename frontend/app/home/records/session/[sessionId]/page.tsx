"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { BackHeader } from "../../../../components/AppHeader";
import {
  fetchDiagnosisSession,
  type DiagnosisSessionDetail,
  type PossibleCondition,
  type Recommendation,
} from "../../../api";

// Severity config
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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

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

export default function SessionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = Number(params.sessionId);

  const [session, setSession] = useState<DiagnosisSessionDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchDiagnosisSession(sessionId);
        setSession(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load session",
        );
      } finally {
        setIsLoading(false);
      }
    })();
  }, [sessionId]);

  // Loading
  if (isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-page-bg">
        <BackHeader title="Session Details" />
        <main className="flex items-center justify-center flex-1">
          <div className="w-6 h-6 border-2 border-nav-blue/30 border-t-nav-blue rounded-full animate-spin" />
          <span className="ml-3 text-sm text-text-label">Loading...</span>
        </main>
      </div>
    );
  }

  // Error
  if (error || !session) {
    return (
      <div className="flex flex-col min-h-screen bg-page-bg">
        <BackHeader title="Session Details" />
        <main className="flex flex-col items-center justify-center flex-1 px-4">
          <div className="bg-severe-bg rounded-2xl border border-severe/20 p-6 text-center max-w-md">
            <span className="text-2xl">⚠️</span>
            <p className="text-sm font-bold text-severe mt-2">
              {error || "Session not found"}
            </p>
            <button
              onClick={() => router.back()}
              className="mt-4 px-6 py-2.5 rounded-xl bg-btn-blue text-white text-sm font-semibold"
            >
              Go Back
            </button>
          </div>
        </main>
      </div>
    );
  }

  const result = session.result_data;
  const severity = result
    ? SEVERITY_CONFIG[result.severity] || SEVERITY_CONFIG.MODERATE
    : null;

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <BackHeader title="Session Details" />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8 gap-4">
        {/* Session Info Banner */}
        <div className="mt-4 bg-surface rounded-2xl border border-border shadow-sm px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-nav-blue/10 flex items-center justify-center text-xl shrink-0">
              🩺
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-primary text-sm">
                {session.patient_name}
              </p>
              <p className="text-xs text-text-chip mt-0.5">
                {formatDate(session.created_at)}
              </p>
            </div>
            <span className="text-xs text-text-muted bg-page-bg px-2.5 py-1 rounded-full font-medium">
              ID: {session.id}
            </span>
          </div>
          {session.symptoms_text && (
            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-xs text-text-label">
                <span className="font-semibold">Symptoms:</span>{" "}
                {session.symptoms_text}
              </p>
            </div>
          )}
        </div>

        {/* No Results */}
        {!result && (
          <div className="bg-surface rounded-2xl border border-border shadow-sm p-6 text-center">
            <p className="text-sm text-text-label">
              No diagnosis result data for this session.
            </p>
          </div>
        )}

        {/* Possible Conditions */}
        {result && result.possible_conditions.length > 0 && (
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
                  const pct =
                    c.probability <= 1
                      ? c.probability * 100
                      : c.probability;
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
                          <ConditionBar pct={pct} likelihood={c.likelihood} />
                        </div>
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </div>
        )}

        {/* Severity Assessment */}
        {result && severity && (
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
        {result && result.recommendations.length > 0 && (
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
          <button
            onClick={() => router.back()}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-nav-blue text-nav-blue text-sm font-semibold hover:bg-possible-bg transition-colors"
          >
            <span>←</span> Back to Records
          </button>
          <button
            onClick={() => router.push("/home")}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-btn-blue text-white text-sm font-semibold hover:bg-nav-blue transition-colors"
          >
            <span>➕</span> New Diagnosis
          </button>
        </div>
      </main>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { BackHeader } from "../components/AppHeader";

const CONDITIONS = [
  {
    name: "Malaria",
    probability: 68,
    badge: "LIKELY",
    isLikely: true,
    description: "Common in your region",
    why: "Fever, headache, chills, duration 2 days",
    emoji: "🦟",
    bg: "#FEF3C7",
  },
  {
    name: "Typhoid Fever",
    probability: 34,
    badge: "POSSIBLE",
    isLikely: false,
    description: "Also Consider",
    why: "Prolonged fever, headache, mild GI symptoms",
    emoji: "🦠",
    bg: "#DBEAFE",
  },
  {
    name: "Viral Fever",
    probability: 18,
    badge: "UNLIKELY",
    isLikely: false,
    description: "Lower probability",
    why: "Fever pattern inconsistent with viral syndrome",
    emoji: "🌡️",
    bg: "#F3F4F6",
  },
];

const NEXT_STEPS = [
  { emoji: "🧪", title: "Test if Available", desc: "Run malaria rapid test or blood test for confirmation" },
  { emoji: "💧", title: "Provide Supportive Care", desc: "Ensure hydration and rest, give fever medication if needed" },
  { emoji: "🏥", title: "Prepare for Referral", desc: "Refer to nearest hospital if symptoms worsen" },
];

function ConditionBar({ pct, isLikely }: { pct: number; isLikely: boolean }) {
  return (
    <div className="mt-2 w-full h-1.5 bg-border rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-700 ${isLikely ? "bg-nav-blue" : "bg-text-label"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function ResultsPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <BackHeader title="Assessment Results" />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8 gap-4">
        {/* Assessment Complete Banner */}
        <div className="mt-4 bg-success-bg border border-success/20 rounded-2xl px-4 py-3.5 flex items-start gap-3">
          <div className="w-9 h-9 rounded-full bg-success flex items-center justify-center text-white text-lg shrink-0">✓</div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <p className="font-bold text-success text-sm">Assessment Complete</p>
              <p className="text-xs text-text-muted">Today, 10:32 AM</p>
            </div>
            <p className="text-xs text-text-label mt-0.5">Based on symptoms and answers provided</p>
          </div>
        </div>

        {/* Possible Conditions */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">🩺</span>
            <div>
              <p className="text-sm font-bold text-text-strong">Possible Conditions</p>
              <p className="text-xs text-text-label">AI-generated guidance, not a diagnosis</p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            {CONDITIONS.map((c, i) => (
              <div key={c.name}>
                {i > 0 && <div className="h-px bg-border mb-3" />}
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0" style={{ background: c.bg }}>
                    {c.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-text-strong text-sm">{c.name}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          c.badge === "LIKELY"
                            ? "bg-likely-bg text-white"
                            : c.badge === "POSSIBLE"
                            ? "bg-possible-bg text-possible-text"
                            : "bg-border text-text-label"
                        }`}>
                          {c.badge}
                        </span>
                        <span className="text-base font-bold text-text-strong">{c.probability}%</span>
                      </div>
                    </div>
                    <p className="text-xs text-text-label mt-0.5">{c.description}</p>
                    <p className="text-xs text-text-body mt-1">
                      <span className="font-semibold">Why: </span>{c.why}
                    </p>
                    <ConditionBar pct={c.probability} isLikely={c.isLikely} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Severity Assessment */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-severe text-lg">❤️‍🔥</span>
            <p className="text-sm font-bold text-text-strong">Severity Assessment</p>
          </div>
          <div className="bg-severe-bg rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="bg-severe text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
                ⚠️ SEVERE
              </span>
              <div>
                <p className="font-semibold text-text-strong text-sm">Refer to Higher Facility</p>
                <p className="text-xs text-text-label mt-0.5">Patient needs prompt medical attention.</p>
              </div>
            </div>
            <span className="text-2xl shrink-0">🚑</span>
          </div>
        </div>

        {/* Recommended Next Steps */}
        <div className="bg-steps-bg rounded-2xl border border-border shadow-sm p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg">📋</span>
            <p className="text-sm font-bold text-text-strong">Recommended Next Steps</p>
          </div>
          <div className="flex flex-col gap-3">
            {NEXT_STEPS.map((step, i) => (
              <div key={i} className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-icon-circle-blue flex items-center justify-center text-base shrink-0">
                  {step.emoji}
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-strong">{step.title}</p>
                  <p className="text-xs text-text-label mt-0.5 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="bg-warning-bg border border-accent/20 rounded-2xl px-4 py-3.5 flex items-start gap-3">
          <span className="text-accent text-lg shrink-0">🛡️</span>
          <p className="text-xs text-warning-text leading-relaxed">
            <span className="font-bold">Important:</span> This is AI guidance only and not a medical diagnosis. Clinical judgment should be used.
          </p>
        </div>

        {/* CTA buttons */}
        <div className="flex gap-3 pt-1 pb-2">
          <button
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-nav-blue text-nav-blue text-sm font-semibold hover:bg-possible-bg transition-colors">
            <span>💾</span> Save Case
          </button>
          <button onClick={() => router.push("/home")}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-btn-blue text-white text-sm font-semibold hover:bg-nav-blue transition-colors">
            <span>➕</span> New Assessment
          </button>
        </div>
      </main>
    </div>
  );
}

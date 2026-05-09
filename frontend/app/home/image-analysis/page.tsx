"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BackHeader } from "../../components/AppHeader";

const CONDITIONS = [
  {
    name: "Fungal Skin Infection",
    confidence: 78,
    icon: "🍄",
    bg: "#FED7AA",
    barColor: "#F97316",
  },
  {
    name: "Dermatitis",
    confidence: 45,
    icon: "🔬",
    bg: "#EDE9FE",
    barColor: "#8B5CF6",
  },
  {
    name: "Eczema",
    confidence: 22,
    icon: "💧",
    bg: "#F3F4F6",
    barColor: "#9CA3AF",
  },
];

const CARE_STEPS = [
  "Keep area clean and dry",
  "Apply antifungal cream (if available)",
  "Avoid scratching the affected area",
  "Refer to dermatologist if not improving in 5 days",
  "Wear loose, breathable clothing over affected area",
];

const DOTS = [0, 1, 2];

export default function ImageAnalysisPage() {
  const router = useRouter();
  const [analyzing, setAnalyzing] = useState(true);
  const [activeDot, setActiveDot] = useState(0);

  // Simulate completing analysis after mount
  if (typeof window !== "undefined" && analyzing) {
    setTimeout(() => setAnalyzing(false), 2500);
    setTimeout(() => setActiveDot(1), 800);
    setTimeout(() => setActiveDot(2), 1800);
  }

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <BackHeader title="Image Analysis" />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8 gap-4">
        <div className="mt-4" />

        {/* Image preview with scan border */}
        <div className={`relative rounded-2xl overflow-hidden border-2 transition-colors duration-700 ${analyzing ? "border-severe" : "border-success"}`}>
          {/* Simulated skin image using gradient */}
          <div className="w-full h-52 bg-gradient-to-br from-[#f4c5a8] via-[#e8a585] to-[#d4856a] flex items-center justify-center relative overflow-hidden">
            {/* Simulated lesion */}
            <div className="absolute w-28 h-28 rounded-full bg-[#c05050]/60 blur-sm" />
            <div className="absolute w-16 h-16 rounded-full bg-[#d44444]/70 flex items-center justify-center text-3xl">
              🔴
            </div>
            {/* Scan line animation */}
            {analyzing && (
              <div className="absolute inset-0 overflow-hidden">
                <div className="absolute w-full h-0.5 bg-white/60 animate-bounce"
                  style={{ animation: "scanline 1.5s linear infinite", top: "40%" }} />
              </div>
            )}
            {/* Corner brackets */}
            <div className={`absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 rounded-tl transition-colors duration-700 ${analyzing ? "border-severe" : "border-success"}`} />
            <div className={`absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 rounded-tr transition-colors duration-700 ${analyzing ? "border-severe" : "border-success"}`} />
            <div className={`absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 rounded-bl transition-colors duration-700 ${analyzing ? "border-severe" : "border-success"}`} />
            <div className={`absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 rounded-br transition-colors duration-700 ${analyzing ? "border-severe" : "border-success"}`} />
          </div>
        </div>

        {/* Status dots */}
        <div className="flex flex-col items-center gap-1">
          <p className={`text-sm font-medium transition-colors duration-500 ${analyzing ? "text-text-label" : "text-success"}`}>
            {analyzing ? "Analyzing image..." : "Analysis complete ✓"}
          </p>
          <div className="flex gap-2">
            {DOTS.map(d => (
              <div key={d}
                className={`w-2 h-2 rounded-full transition-all duration-500 ${
                  d <= activeDot ? "bg-nav-blue scale-125" : "bg-border"
                }`} />
            ))}
          </div>
        </div>

        {/* Results — shown after analyzing */}
        <div className={`flex flex-col gap-4 transition-all duration-500 ${analyzing ? "opacity-30 pointer-events-none" : "opacity-100"}`}>

          {/* Possible Conditions */}
          <div className="bg-surface rounded-2xl border border-border shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">🩺</span>
              <p className="text-sm font-bold text-text-chip">Possible Conditions</p>
            </div>
            <div className="flex flex-col gap-3">
              {CONDITIONS.map((c, i) => (
                <div key={c.name}>
                  {i > 0 && <div className="h-px bg-border mb-3" />}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0"
                      style={{ background: c.bg }}>
                      {c.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-primary text-sm">{c.name}</p>
                        <p className="text-sm font-bold text-text-strong">{c.confidence}%</p>
                      </div>
                      <p className="text-xs text-text-label mt-0.5">Confidence: {c.confidence}%</p>
                      <div className="mt-1.5 w-full h-1.5 bg-border rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${c.confidence}%`, background: c.barColor }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Suggested Care */}
          <div className="bg-steps-bg rounded-2xl border border-border shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">📋</span>
              <p className="text-sm font-bold text-text-strong">Suggested Care</p>
            </div>
            <ul className="flex flex-col gap-2">
              {CARE_STEPS.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-text-body">
                  <span className="w-1.5 h-1.5 rounded-full bg-nav-blue mt-1.5 shrink-0" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Disclaimer */}
          <div className="bg-warning-bg border border-accent/20 rounded-2xl px-4 py-3 flex items-start gap-3">
            <span className="text-accent text-base shrink-0">🛡️</span>
            <p className="text-xs text-warning-text leading-relaxed">
              <span className="font-bold">Note:</span> Image AI is assistive only. Always confirm findings with a qualified clinician.
            </p>
          </div>
        </div>

        {/* CTA buttons */}
        <div className="flex gap-3 pt-1">
          <button className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border-2 border-nav-blue text-nav-blue text-sm font-semibold hover:bg-possible-bg transition-colors">
            <span>💾</span> Save Case
          </button>
          <button onClick={() => router.push("/home")}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-btn-blue text-white text-sm font-semibold hover:bg-nav-blue transition-colors">
            <span>🔄</span> New Assessment
          </button>
        </div>
      </main>

      <style>{`
        @keyframes scanline {
          0% { top: 0%; }
          100% { top: 100%; }
        }
      `}</style>
    </div>
  );
}

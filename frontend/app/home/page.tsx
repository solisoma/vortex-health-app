"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { NavHeader, BottomNav } from "../components/AppHeader";

const QUICK_SYMPTOMS = [
  "Fever",
  "Cough",
  "Headache",
  "Diarrhea",
  "Vomiting",
  "Fatigue",
  "Chills",
  "Rash",
  "Body Ache",
  "Sore Throat",
];

const RECENT = [
  {
    id: "r1",
    title: "Fever + Headache",
    time: "Today, 11:40 AM",
    severity: "SEVERE",
    emoji: "🌡️",
    bg: "#FEF3C7",
  },
  {
    id: "r2",
    title: "Skin Rash Case",
    time: "Yesterday, 5:15 PM",
    severity: null,
    emoji: "🔬",
    bg: "#EDE9FE",
  },
];

export default function HomePage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [symptomInput, setSymptomInput] = useState("");

  const getSymptoms = () =>
    symptomInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const isSelected = (s: string) => getSymptoms().includes(s);

  const toggleSymptom = (s: string) => {
    const current = getSymptoms();
    const updated = current.includes(s)
      ? current.filter((x) => x !== s)
      : [...current, s];
    setSymptomInput(updated.join(", "));
    inputRef.current?.focus();
  };

  const handleAnalyze = () => {
    if (symptomInput.trim()) {
      // Store symptoms for next page
      if (typeof window !== "undefined") {
        sessionStorage.setItem("symptoms", symptomInput.trim());
      }
      router.push("/assessment");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <NavHeader />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-28">
        {/* Hero */}
        <div className="mt-6 mb-5">
          <h1 className="text-2xl font-bold text-primary">
            Votex AI Assistant
          </h1>
          <p className="text-sm text-text-label mt-1">
            Describe patient symptoms to begin AI-powered analysis
          </p>
        </div>

        {/* Symptom input */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm focus-within:ring-2 focus-within:ring-nav-blue/30 focus-within:border-nav-blue/40 transition-all duration-200">
          <div className="flex items-center gap-2 px-4 py-3">
            <input
              ref={inputRef}
              id="symptom-input"
              type="text"
              value={symptomInput}
              onChange={(e) => setSymptomInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
              placeholder="Enter symptoms (e.g. fever, headache...)"
              className="flex-1 bg-transparent outline-none text-text-body placeholder:text-text-label text-sm"
            />
            <button
              aria-label="Voice input"
              className="p-2 rounded-xl text-text-icon hover:text-nav-blue hover:bg-page-bg transition-colors"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
            </button>
            <button
              aria-label="Camera / Image Analysis"
              onClick={() => router.push("/image-analysis")}
              className="p-2 rounded-xl text-text-icon hover:text-nav-blue hover:bg-page-bg transition-colors"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </button>
          </div>
          {/* Selected chips strip inside the input box */}
          {getSymptoms().length > 0 && (
            <div className="px-4 pb-3 flex flex-wrap gap-1.5">
              {getSymptoms().map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-nav-blue/10 text-nav-blue font-medium"
                >
                  {s}
                  <button
                    onClick={() => toggleSymptom(s)}
                    className="hover:text-severe transition-colors"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Quick Symptoms */}
        <div className="mt-5">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-sm font-medium text-text-label whitespace-nowrap">
              Quick Symptoms:
            </span>
            <div className="flex-1 h-px bg-border" />
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_SYMPTOMS.map((s) => (
              <button
                key={s}
                id={`chip-${s.toLowerCase().replace(/\s/g, "-")}`}
                onClick={() => toggleSymptom(s)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 ${
                  isSelected(s)
                    ? "bg-nav-blue text-white border-nav-blue shadow-sm scale-[1.04]"
                    : "bg-surface text-text-chip border-border hover:border-nav-blue hover:text-nav-blue"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Recent assessments */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-text-label whitespace-nowrap">
                Recent Assessments:
              </span>
              <div className="flex-1 h-px bg-border w-8" />
            </div>
            <button
              onClick={() => router.push("/records")}
              className="text-xs text-nav-blue font-medium hover:underline"
            >
              View All
            </button>
          </div>
          <div className="flex flex-col gap-2">
            {RECENT.map((r) => (
              <button
                key={r.id}
                onClick={() => router.push("/results")}
                className="flex items-center gap-3 bg-surface rounded-xl border border-border px-4 py-3 hover:border-nav-blue/40 hover:shadow-sm transition-all text-left w-full"
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0"
                  style={{ background: r.bg }}
                >
                  {r.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary truncate">
                    {r.title}
                  </p>
                  <p className="text-xs text-text-chip">{r.time}</p>
                </div>
                {r.severity && (
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full text-white bg-severe shrink-0">
                    {r.severity}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1" />

        {/* Analyze CTA */}
        <div className="mt-8">
          <button
            id="analyze-btn"
            onClick={handleAnalyze}
            disabled={!symptomInput.trim()}
            className="w-full bg-btn-blue text-white font-semibold py-4 rounded-2xl shadow-md
              hover:bg-nav-blue active:scale-[0.98] transition-all duration-200 text-base
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Analyze Patient
          </button>
          <p className="text-center text-xs text-text-muted mt-2.5">
            AI-generated guidance — not a medical diagnosis
          </p>
        </div>
      </main>

      <BottomNav active="home" />
    </div>
  );
}

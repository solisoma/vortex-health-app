"use client";

import { useState } from "react";

const QUICK_SYMPTOMS = [
  "Fever",
  "Cough",
  "Headache",
  "Diarrhea",
  "Vomiting",
  "Fatigue",
];

const NAV_LINKS = ["Dashboard", "History", "Settings"];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(["Fever"]);
  const [symptomInput, setSymptomInput] = useState("");
  const isOffline = false; // toggle this when needed

  const toggleSymptom = (s: string) =>
    setSelected((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );

  return (
    <div className="flex flex-col min-h-screen bg-page-bg font-sans">
      {/* ── Header ────────────────────────────────────────────────── */}
      <header className="fixed top-0 inset-x-0 z-50 bg-nav-blue text-white shadow-lg">
        <div className="px-4 md:px-8 py-3.5 flex items-center justify-between max-w-5xl mx-auto">

          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight">Vortex Health AI</span>
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <button
                key={link}
                className="px-3 py-1.5 rounded-lg text-sm text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                {link}
              </button>
            ))}
          </nav>

          {/* Desktop right actions */}
          <div className="hidden md:flex items-center gap-3">
            <button className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 transition-colors text-sm font-medium">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Analysis
            </button>

            {/* Status badge */}
            <div className="flex items-center gap-1.5 text-sm">
              <span
                className={`w-2 h-2 rounded-full ${isOffline ? "bg-yellow-400" : "bg-status-green"} animate-pulse`}
              />
              <span className="text-white/90">{isOffline ? "Offline" : "Online"}</span>
            </div>

            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm font-semibold hover:bg-white/30 transition-colors cursor-pointer select-none">
              U
            </div>
          </div>

          {/* Mobile right: status + hamburger */}
          <div className="flex md:hidden items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${isOffline ? "bg-yellow-400" : "bg-status-green"} animate-pulse`}
              />
              <span>{isOffline ? "Offline Mode" : "Online"}</span>
            </div>

            {/* Animated hamburger */}
            <button
              id="hamburger-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              className="p-2 rounded-lg hover:bg-white/15 transition-colors"
            >
              <div className="w-5 h-4 relative flex flex-col justify-between">
                <span
                  className={`block h-0.5 w-full bg-white rounded-full origin-center transition-all duration-300 ease-in-out ${
                    menuOpen ? "rotate-45 translate-y-[7px]" : ""
                  }`}
                />
                <span
                  className={`block h-0.5 w-full bg-white rounded-full transition-all duration-300 ease-in-out ${
                    menuOpen ? "opacity-0 scale-x-0" : ""
                  }`}
                />
                <span
                  className={`block h-0.5 w-full bg-white rounded-full origin-center transition-all duration-300 ease-in-out ${
                    menuOpen ? "-rotate-45 -translate-y-[9px]" : ""
                  }`}
                />
              </div>
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        <div
          className={`md:hidden overflow-hidden transition-all duration-300 ease-in-out ${
            menuOpen ? "max-h-72 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="bg-nav-blue border-t border-white/10 px-4 pb-4 pt-2 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <button
                key={link}
                className="text-left w-full px-4 py-3 rounded-xl text-sm text-white/90 hover:bg-white/10 hover:text-white transition-colors"
              >
                {link}
              </button>
            ))}
            <div className="mt-1 pt-3 border-t border-white/10 flex items-center gap-3 px-4">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-sm font-semibold">
                U
              </div>
              <div>
                <p className="text-sm font-medium">User Profile</p>
                <p className="text-xs text-white/60">View & edit profile</p>
              </div>
            </div>
            <button className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 transition-colors text-sm font-medium">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Analysis
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ──────────────────────────────────────────── */}
      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 md:px-6 pt-20 md:pt-20 pb-6">

        {/* Page title */}
        <div className="mt-6 mb-6">
          <h1 className="text-xl md:text-2xl font-bold text-text-strong">
            RuralCare AI Assistant
          </h1>
          <p className="text-sm text-text-label mt-1">
            Enter patient symptoms to begin AI analysis
          </p>
        </div>

        {/* Symptom input */}
        <div
          id="symptom-input-wrapper"
          className="flex items-center gap-2 bg-surface rounded-2xl border border-border px-4 py-3 shadow-sm focus-within:ring-2 focus-within:ring-nav-blue/30 focus-within:border-nav-blue/40 transition-all duration-200"
        >
          <input
            id="symptom-input"
            type="text"
            value={symptomInput}
            onChange={(e) => setSymptomInput(e.target.value)}
            placeholder="Enter symptoms (e.g. fever, headache...)"
            className="flex-1 bg-transparent outline-none text-text-body placeholder:text-text-label text-sm md:text-base"
          />

          {/* Mic */}
          <button
            id="mic-btn"
            aria-label="Voice input"
            className="p-2 rounded-xl text-text-icon hover:bg-page-bg hover:text-nav-blue transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
              />
            </svg>
          </button>

          {/* Camera */}
          <button
            id="camera-btn"
            aria-label="Camera input"
            className="p-2 rounded-xl text-text-icon hover:bg-page-bg hover:text-nav-blue transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

        {/* Quick symptoms */}
        <div className="mt-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-sm font-medium text-text-label whitespace-nowrap">
              Quick Symptoms:
            </span>
            <div className="flex-1 h-px bg-border" />
          </div>

          <div className="flex flex-wrap gap-2">
            {QUICK_SYMPTOMS.map((symptom) => {
              const isActive = selected.includes(symptom);
              return (
                <button
                  key={symptom}
                  id={`chip-${symptom.toLowerCase()}`}
                  onClick={() => toggleSymptom(symptom)}
                  className={`px-4 py-2 rounded-full text-sm font-medium border transition-all duration-200 select-none
                    ${
                      isActive
                        ? "bg-nav-blue text-white border-nav-blue shadow-sm scale-[1.03]"
                        : "bg-surface text-text-chip border-border hover:border-nav-blue hover:text-text-chip-active hover:shadow-sm"
                    }`}
                >
                  {symptom}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected summary (shows when chips are selected) */}
        {selected.length > 0 && (
          <div className="mt-5 px-4 py-3 bg-possible-bg rounded-xl border border-possible-text/20 flex items-start gap-2">
            <svg
              className="w-4 h-4 mt-0.5 text-possible-text shrink-0"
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
            <p className="text-xs text-possible-text">
              <span className="font-semibold">Selected:</span>{" "}
              {selected.join(", ")}
            </p>
          </div>
        )}

        {/* Spacer pushes button to bottom */}
        <div className="flex-1" />

        {/* Analyze button */}
        <div className="mt-8">
          <button
            id="analyze-btn"
            className="w-full bg-btn-blue text-white font-semibold py-4 rounded-2xl shadow-md
              hover:bg-nav-blue active:scale-[0.98] transition-all duration-200 text-base
              disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={selected.length === 0 && symptomInput.trim() === ""}
          >
            Analyze Patient
          </button>
          <p className="text-center text-xs text-text-muted mt-3">
            AI-generated guidance — not a medical diagnosis
          </p>
        </div>
      </main>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BackHeader } from "../components/AppHeader";

const QUESTIONS = [
  {
    id: 1,
    question: "How long have the symptoms lasted?",
    options: ["Less than 1 day", "1–2 days", "3–5 days", "More than 5 days"],
    aiNote: "Duration helps distinguish acute viral illness from bacterial infections. Malaria typically presents within 1–3 days of exposure.",
  },
  {
    id: 2,
    question: "Does the patient have chills or shivering?",
    options: ["Yes", "No", "Not Sure"],
    aiNote: "Cyclical chills alongside fever are a hallmark sign of malaria in endemic regions. This significantly raises malaria probability.",
  },
  {
    id: 3,
    question: "Is there any loss of appetite or nausea?",
    options: ["Yes", "No", "Not Sure"],
    aiNote: "GI symptoms combined with fever may suggest typhoid or hepatitis A, especially in areas with poor water sanitation.",
  },
  {
    id: 4,
    question: "Any recent travel to rural or forested areas?",
    options: ["Yes", "No", "Not Sure"],
    aiNote: "Travel to endemic areas is the primary risk factor for malaria and dengue. This information is critical for triage.",
  },
  {
    id: 5,
    question: "Has the patient taken any medication for these symptoms?",
    options: ["Yes – Paracetamol", "Yes – Antibiotics", "No medication", "Not Sure"],
    aiNote: "Prior medication can mask fever and affect diagnostic accuracy. Antibiotic use may also indicate a previous suspected infection.",
  },
];

export default function AssessmentPage() {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [aiOpen, setAiOpen] = useState(false);

  const q = QUESTIONS[current];
  const answered = answers[current];
  const progress = Math.round(((current) / QUESTIONS.length) * 100);

  // Read symptoms from sessionStorage for the summary
  const symptoms =
    typeof window !== "undefined"
      ? sessionStorage.getItem("symptoms") || "Fever, Headache"
      : "Fever, Headache";

  const handleNext = () => {
    if (current < QUESTIONS.length - 1) {
      setCurrent(c => c + 1);
      setAiOpen(false);
    } else {
      router.push("/results");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <BackHeader title="Patient Assessment" />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8">
        {/* Progress */}
        <div className="mt-4 mb-5">
          <div className="flex justify-between text-xs text-text-muted mb-1.5">
            <span>Question {current + 1} of {QUESTIONS.length}</span>
            <span>{progress}% complete</span>
          </div>
          <div className="w-full h-1.5 bg-border rounded-full overflow-hidden">
            <div
              className="h-full bg-nav-blue rounded-full transition-all duration-500"
              style={{ width: `${progress + 20}%` }}
            />
          </div>
        </div>

        {/* Patient Summary Card */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-4 mb-5">
          <p className="text-sm font-bold text-text-strong mb-3">Patient Summary</p>
          <div className="h-px bg-border mb-3" />
          <div className="flex items-center gap-3 mb-2.5">
            <div className="w-8 h-8 rounded-full bg-severe/10 flex items-center justify-center text-sm shrink-0">🌡️</div>
            <div>
              <span className="text-xs text-text-label">Symptoms: </span>
              <span className="text-sm font-medium text-text-strong">{symptoms}</span>
            </div>
          </div>
          <div className="h-px bg-border/60 mb-2.5" />
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-possible-bg flex items-center justify-center text-sm shrink-0">⏱️</div>
            <div>
              <span className="text-xs text-text-label">Duration: </span>
              <span className="text-sm font-medium text-text-strong">
                {answers[0] || "Not yet answered"}
              </span>
            </div>
          </div>
          {Object.keys(answers).length > 1 && (
            <>
              <div className="h-px bg-border/60 my-2.5" />
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(answers).slice(1).map(([k, v]) => (
                  <span key={k} className="text-xs px-2.5 py-1 rounded-full bg-page-bg border border-border text-text-label">
                    Q{parseInt(k) + 1}: <span className="text-text-body font-medium">{v}</span>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Question */}
        <div className="mb-5">
          <p className="text-xs font-semibold text-nav-blue uppercase tracking-wider mb-2">
            Question {current + 1} of {QUESTIONS.length}
          </p>
          <h2 className="text-xl font-bold text-text-strong leading-snug">{q.question}</h2>
        </div>

        {/* Answer options */}
        <div className="flex flex-col gap-2.5 mb-5">
          {q.options.map(opt => (
            <button key={opt} onClick={() => setAnswers(prev => ({ ...prev, [current]: opt }))}
              className={`w-full text-left px-5 py-3.5 rounded-xl border text-sm font-medium transition-all duration-200 ${
                answered === opt
                  ? "bg-nav-blue text-white border-nav-blue shadow-sm scale-[1.01]"
                  : "bg-surface text-text-body border-border hover:border-nav-blue hover:text-nav-blue hover:shadow-sm"
              }`}>
              {opt}
            </button>
          ))}
        </div>

        {/* AI Analysis accordion */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
          <button onClick={() => setAiOpen(v => !v)}
            className="w-full flex items-center justify-between px-4 py-3.5 text-sm font-semibold text-text-strong">
            <div className="flex items-center gap-2">
              <span className="text-base">🤖</span>
              <span>AI Analysis Insight</span>
            </div>
            <svg className={`w-4 h-4 text-text-label transition-transform duration-300 ${aiOpen ? "rotate-180" : ""}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <div className={`overflow-hidden transition-all duration-300 ${aiOpen ? "max-h-40 opacity-100" : "max-h-0 opacity-0"}`}>
            <div className="px-4 pb-4 border-t border-border">
              <div className="mt-3 bg-possible-bg rounded-xl p-3">
                <p className="text-xs leading-relaxed text-possible-text">{q.aiNote}</p>
              </div>
            </div>
          </div>
          {!aiOpen && (
            <p className="px-4 pb-3.5 text-xs text-text-muted -mt-1">Tap to expand AI reasoning</p>
          )}
        </div>

        <div className="flex-1" />

        {/* Next button */}
        <div className="mt-8">
          <button onClick={handleNext} disabled={!answered}
            className="w-full bg-btn-blue text-white font-semibold py-4 rounded-2xl shadow-md
              hover:bg-nav-blue active:scale-[0.98] transition-all duration-200 text-base
              disabled:opacity-40 disabled:cursor-not-allowed">
            {current === QUESTIONS.length - 1 ? "View Results →" : "Next Question"}
          </button>
          <p className="text-center text-xs text-text-muted mt-2.5">
            Select an answer to continue
          </p>
        </div>
      </main>
    </div>
  );
}

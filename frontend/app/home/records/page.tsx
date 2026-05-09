"use client";

import { useRouter } from "next/navigation";
import { NavHeader, BottomNav } from "../../components/AppHeader";

const RECORDS = [
  {
    id: "1",
    title: "Fever + Headache",
    date: "Today, 11:40 AM",
    conditions: "Malaria, Typhoid",
    severity: "SEVERE",
    emoji: "💊",
    bg: "#FEF3C7",
    type: "symptom",
  },
  {
    id: "2",
    title: "Skin Rash Case",
    date: "Yesterday, 5:15 PM",
    conditions: "Fungal Skin Infection",
    severity: null,
    emoji: "🔬",
    bg: "#EDE9FE",
    type: "image",
  },
  {
    id: "3",
    title: "Cough + Fatigue",
    date: "Apr 23, 2024, 9:20 AM",
    conditions: "Upper Respiratory Infection",
    severity: null,
    emoji: "🫁",
    bg: "#DBEAFE",
    type: "symptom",
  },
  {
    id: "4",
    title: "Chest Pain + Dizziness",
    date: "Apr 20, 2024, 2:10 PM",
    conditions: "Hypertension, Anxiety",
    severity: "MODERATE",
    emoji: "❤️",
    bg: "#FEE2E2",
    type: "symptom",
  },
  {
    id: "5",
    title: "Wound Assessment",
    date: "Apr 18, 2024, 8:45 AM",
    conditions: "Infected laceration",
    severity: null,
    emoji: "🩹",
    bg: "#F3F4F6",
    type: "image",
  },
];

export default function RecordsPage() {
  const router = useRouter();

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <NavHeader />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-24">
        <div className="mt-5 mb-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-text-chip">Patient Records</h1>
          <span className="text-xs text-text-muted bg-surface border border-border px-2.5 py-1 rounded-full">
            {RECORDS.length} cases
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {RECORDS.map(r => (
            <button
              key={r.id}
              onClick={() => router.push(r.type === "image" ? "/home/image-analysis" : "/home/results")}
              className="bg-surface rounded-2xl border border-border shadow-sm p-4 text-left hover:border-nav-blue/40 hover:shadow-md transition-all w-full"
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0"
                  style={{ background: r.bg }}
                >
                  {r.emoji}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-primary text-sm truncate">{r.title}</p>
                    <svg className="w-4 h-4 text-text-label shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                  <p className="text-xs text-text-chip mt-0.5">{r.date}</p>
                  <p className="text-xs text-text-label  mt-1">
                    {r.type === "image" ? "Image Analysis: " : "Possible Conditions: "}
                    <span className="font-semibold">{r.conditions}</span>
                  </p>
                </div>
              </div>
              {r.severity && (
                <div className="mt-2.5 flex justify-end">
                  <span className={`text-xs font-bold px-3 py-1 rounded-full text-white ${
                    r.severity === "SEVERE" ? "bg-severe" : "bg-accent"
                  }`}>
                    {r.severity}
                  </span>
                </div>
              )}
            </button>
          ))}
        </div>
      </main>

      <BottomNav active="records" />
    </div>
  );
}

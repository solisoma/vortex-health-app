"use client";

import { CheckCircle, GroupIcon, NotebookIcon, SearchCheck, User2, Users2 } from "lucide-react";
import type { SummaryStats } from "../../research/studies/types";

interface NarrativeSummaryProps {
  summary: string;
  stats: SummaryStats;
}

const STAT_ITEMS: {
  key: keyof SummaryStats;
  label: string;
  icon: React.ReactNode;
  suffix?: string;
}[] = [
  {
    key: "documentsAnalyzed",
    label: "Documents Analyzed",
    icon: <NotebookIcon className="w-5 h-5 text-primary" />
  },
  {
    key: "patientsExtracted",
    label: "Patients Extracted",
    icon: <Users2 className="w-5 h-5 text-primary" />
  },
  {
    key: "findingsExtracted",
    label: "Findings Extracted",
    icon: <SearchCheck className="w-5 h-5 text-primary" />,
  },
  {
    key: "extractionConfidence",
    label: "Extraction Confidence",
    suffix: "%",
    icon: <CheckCircle className="w-5 h-5 text-green-500" />,
  },
];

export default function NarrativeSummary({ summary, stats }: NarrativeSummaryProps) {
  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5 flex flex-col gap-5">
      {/* Left — sparkle icon + narrative */}
      <div className="flex gap-4 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center text-white text-lg shrink-0">
          ✦
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-bold text-text-strong mb-1.5">Narrative Summary</h3>
          <p className="text-sm text-text-body leading-relaxed">{summary}</p>
        </div>
      </div>

      {/* Right — stat cards */}
      <div className="flex flex-wrap gap-3 shrink-0">
        {STAT_ITEMS.map((item) => (
          <div
            key={item.key}
            className="flex grow items-center gap-3 bg-page-bg rounded-xl px-4 py-3 min-w-[130px]"
          >
            <div className="w-9 h-9 rounded-lg bg-goal-selected-bg flex items-center justify-center shrink-0">
              {item.icon}
            </div>
            <div>
              <p className="text-xl font-bold text-text-strong leading-tight">
                {stats[item.key].toLocaleString()}
                {item.suffix || ""}
              </p>
              <p className="text-[11px] text-text-label leading-tight whitespace-nowrap">
                {item.label}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

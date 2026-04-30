"use client";

import type { SeverityData } from "../../research/studies/types";

const SEVERITY_CONFIG = [
  { key: "mild" as const, label: "Mild", dotColor: "bg-possible-text" },
  { key: "moderate" as const, label: "Moderate", dotColor: "bg-likely-bg" },
  { key: "severe" as const, label: "Severe", dotColor: "bg-severe" },
  { key: "none" as const, label: "None", dotColor: "bg-text-label" },
];

interface SeveritySummaryProps {
  data: SeverityData;
}

export default function SeveritySummary({ data }: SeveritySummaryProps) {
  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5">
      <h3 className="text-sm font-bold text-text-strong mb-4">Severity Summary</h3>

      <div className="grid grid-cols-2 gap-3">
        {SEVERITY_CONFIG.map(({ key, label, dotColor }) => (
          <div
            key={key}
            className="rounded-xl border border-border p-3 flex flex-col items-center text-center"
          >
            <div className="flex items-center gap-1.5 mb-1">
              <span className={`w-2 h-2 rounded-full ${dotColor}`} />
              <span className="text-[11px] font-semibold text-text-label">{label}</span>
            </div>
            <p className="text-2xl font-bold text-text-strong">{data[key].count}</p>
            <p className="text-[11px] text-text-muted">({data[key].percentage}%)</p>
          </div>
        ))}
      </div>
    </div>
  );
}

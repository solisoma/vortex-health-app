"use client";

import type { SymptomData } from "../../research/studies/types";

interface SymptomsDonutChartProps {
  data: SymptomData[];
  totalFindings: number;
}

export default function SymptomsDonutChart({ data, totalFindings }: SymptomsDonutChartProps) {
  // Build conic-gradient segments
  let accumulated = 0;
  const gradientParts = data.map((d) => {
    const start = accumulated;
    accumulated += d.percentage;
    return `${d.color} ${start}% ${accumulated}%`;
  });
  const conicGradient = `conic-gradient(${gradientParts.join(", ")})`;

  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5">
      <h3 className="text-sm font-bold text-text-strong mb-4">Symptoms Distribution</h3>

      <div className="flex items-center gap-6">
        {/* Donut */}
        <div className="relative w-36 h-36 shrink-0">
          <div
            className="w-full h-full rounded-full"
            style={{ background: conicGradient }}
          />
          {/* Center cutout */}
          <div className="absolute inset-[20%] rounded-full bg-surface" />
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          {data.map((d) => (
            <div key={d.name} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ background: d.color }}
                />
                <span className="text-xs text-text-body truncate">{d.name}</span>
              </div>
              <span className="text-xs text-text-label font-medium whitespace-nowrap">
                {d.percentage}% ({d.count})
              </span>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-text-label mt-3 text-center">
        Total Findings: {totalFindings}
      </p>
    </div>
  );
}

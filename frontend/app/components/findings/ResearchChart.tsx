"use client";

import { useMemo } from "react";
import type { ChartConfiguration } from "../../research/studies/api";

interface ResearchChartProps {
  chart: ChartConfiguration;
}

// Color palette for chart segments
const CHART_COLORS = [
  "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", "#10B981",
  "#EC4899", "#14B8A6", "#F97316", "#6366F1", "#84CC16",
];

export default function ResearchChart({ chart }: ResearchChartProps) {
  const { chart_type, title, data_points } = chart;
  const total = useMemo(
    () => data_points.reduce((sum, d) => sum + d.value, 0),
    [data_points],
  );

  if (data_points.length === 0) return null;

  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5">
      <h3 className="text-sm font-bold text-text-strong mb-4">{title}</h3>

      {chart_type === "pie" ? (
        <PieChart dataPoints={data_points} total={total} />
      ) : chart_type === "bar" ? (
        <BarChart dataPoints={data_points} />
      ) : (
        <BarChart dataPoints={data_points} />
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-2 mt-4">
        {data_points.map((dp, i) => (
          <div key={dp.label} className="flex items-center gap-1.5 text-xs text-text-label">
            <div
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
            />
            <span>
              {dp.label}{" "}
              <span className="font-semibold text-text-body">
                {chart_type === "pie"
                  ? `${total > 0 ? ((dp.value / total) * 100).toFixed(1) : 0}%`
                  : dp.value}
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Pie Chart (SVG donut) ─────────────────────────────────────────────────────

function PieChart({
  dataPoints,
  total,
}: {
  dataPoints: { label: string; value: number }[];
  total: number;
}) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="flex items-center justify-center">
      <svg viewBox="0 0 160 160" className="w-36 h-36">
        {dataPoints.map((dp, i) => {
          const pct = total > 0 ? dp.value / total : 0;
          const dashLength = pct * circumference;
          const dashOffset = -accumulated * circumference;
          accumulated += pct;

          return (
            <circle
              key={dp.label}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke={CHART_COLORS[i % CHART_COLORS.length]}
              strokeWidth="20"
              strokeDasharray={`${dashLength} ${circumference - dashLength}`}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          );
        })}
        {/* Center label */}
        <text x="80" y="76" textAnchor="middle" className="fill-text-strong text-xl font-bold">
          {total}
        </text>
        <text x="80" y="94" textAnchor="middle" className="fill-text-label text-[10px]">
          Total
        </text>
      </svg>
    </div>
  );
}

// ── Bar Chart (CSS-based) ─────────────────────────────────────────────────────

function BarChart({
  dataPoints,
}: {
  dataPoints: { label: string; value: number }[];
}) {
  const maxVal = Math.max(...dataPoints.map((d) => d.value), 1);

  return (
    <div className="flex flex-col gap-2.5">
      {dataPoints.map((dp, i) => {
        const pct = (dp.value / maxVal) * 100;
        return (
          <div key={dp.label} className="flex items-center gap-3">
            <span className="text-xs text-text-label w-20 truncate text-right shrink-0">
              {dp.label}
            </span>
            <div className="flex-1 h-6 bg-page-bg rounded-lg overflow-hidden">
              <div
                className="h-full rounded-lg transition-all duration-500 flex items-center justify-end pr-2"
                style={{
                  width: `${Math.max(pct, 4)}%`,
                  backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                }}
              >
                <span className="text-[10px] font-bold text-white">
                  {dp.value}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

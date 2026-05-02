"use client";

import Link from "next/link";
import type { AdverseEventAlert, AlertSeverity } from "../../research/dashboard/types";

const SEVERITY_STYLES: Record<AlertSeverity, string> = {
  High: "bg-severe-bg text-severe",
  Medium: "bg-likely-bg/15 text-likely-bg",
  Low: "bg-possible-bg text-possible-text",
};

const ALERT_ICON_STYLES: Record<AlertSeverity, string> = {
  High: "bg-severe text-white",
  Medium: "bg-likely-bg text-white",
  Low: "bg-primary text-white",
};

// Mini sparkline rendered with SVG polyline
function Sparkline({ data, severity }: { data: number[]; severity: AlertSeverity }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 80;
  const h = 24;
  const points = data
    .map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`)
    .join(" ");

  const strokeColor = severity === "High" ? "#DC2626" : severity === "Medium" ? "#F5A623" : "#3B82F6";

  return (
    <svg width={w} height={h} className="shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface AdverseEventAlertsProps {
  alerts: AdverseEventAlert[];
}

export default function AdverseEventAlerts({ alerts }: AdverseEventAlertsProps) {
  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm flex-1">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="text-sm font-bold text-text-strong">Adverse Event Alerts</h3>
        <Link href="#" className="text-xs font-medium text-primary hover:underline">
          View all
        </Link>
      </div>

      {/* Alert rows */}
      <div className="px-5 pb-5 flex flex-col gap-3">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-primary/20 hover:shadow-sm transition-all"
          >
            {/* Severity icon */}
            <div className={`w-9 h-9 rounded-full ${ALERT_ICON_STYLES[alert.severity]} flex items-center justify-center text-sm shrink-0`}>
              {alert.severity === "High" ? "⚠" : alert.severity === "Medium" ? "●" : "ℹ"}
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-strong truncate">
                {alert.drugName} – {alert.symptom}
              </p>
              <p className="text-[11px] text-text-label">
                {alert.reportCount} reports {alert.timeframe}
              </p>
            </div>

            {/* Sparkline */}
            <Sparkline data={alert.trend} severity={alert.severity} />

            {/* Severity badge */}
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${SEVERITY_STYLES[alert.severity]}`}>
              {alert.severity}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

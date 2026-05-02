"use client";

import { Users, FileText, FlaskConical, ShieldAlert } from "lucide-react";
import type { DashboardStat } from "../../research/dashboard/types";

const STAT_ICONS = [
  <Users key="users" className="w-6 h-6" />,
  <FileText key="docs" className="w-6 h-6" />,
  <FlaskConical key="studies" className="w-6 h-6" />,
  <ShieldAlert key="alerts" className="w-6 h-6" />,
];

interface StatsGridProps {
  stats: DashboardStat[];
}

export default function StatsGrid({ stats }: StatsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <div
          key={stat.label}
          className="bg-surface rounded-2xl border border-border shadow-sm p-5 flex items-center gap-4
            hover:shadow-md transition-shadow"
        >
          <div className={`w-12 h-12 rounded-xl ${stat.iconBg} ${stat.iconColor} flex items-center justify-center shrink-0`}>
            {STAT_ICONS[i]}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-label font-medium">{stat.label}</p>
            <p className="text-2xl font-bold text-text-strong mt-0.5">
              {stat.value.toLocaleString()}
            </p>
            <p className="text-[11px] text-status-green font-medium mt-0.5">{stat.change}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

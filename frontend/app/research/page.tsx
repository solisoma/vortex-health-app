"use client";

import { DASHBOARD_STATS, RECENT_UPLOADS, ADVERSE_ALERTS, QUICK_ACTIONS } from "./dashboard/mock-data";

import StatsGrid from "../components/dashboard/StatsGrid";
import RecentUploads from "../components/dashboard/RecentUploads";
import AdverseEventAlerts from "../components/dashboard/AdverseEventAlerts";
import QuickActions from "../components/dashboard/QuickActions";

export default function ResearchDashboardHome() {
  return (
    <div className="max-w-[1400px] mx-auto animate-in fade-in duration-500 flex flex-col gap-8">
      <div className="mb-2">
        <h1 className="text-3xl font-black text-[#0F172A] tracking-tight">
          Dashboard Overview
        </h1>
        <p className="text-slate-500 mt-2 text-sm font-medium">
          Welcome back, Dr. Sarah Johnson
        </p>
      </div>

      {/* Stats cards */}
      <StatsGrid stats={DASHBOARD_STATS} />

      {/* Two columns: Recent Uploads + Adverse Event Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <RecentUploads uploads={RECENT_UPLOADS} />
        <AdverseEventAlerts alerts={ADVERSE_ALERTS} />
      </div>

      {/* Quick Actions */}
      <QuickActions actions={QUICK_ACTIONS} />
    </div>
  );
}

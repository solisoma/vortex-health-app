"use client";

import { DASHBOARD_STATS, RECENT_UPLOADS, ADVERSE_ALERTS, QUICK_ACTIONS } from "./dashboard/mock-data";

import StatsGrid from "../components/dashboard/StatsGrid";
import RecentUploads from "../components/dashboard/RecentUploads";
import AdverseEventAlerts from "../components/dashboard/AdverseEventAlerts";
import QuickActions from "../components/dashboard/QuickActions";

export default function DashboardHome() {
  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-text-strong">Dashboard Overview</h1>
        <p className="text-sm text-text-label mt-0.5">Welcome back, Dr. Sarah Johnson</p>
      </div>

      {/* Stats cards */}
      <StatsGrid stats={DASHBOARD_STATS} />

      {/* Two columns: Recent Uploads + Adverse Event Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentUploads uploads={RECENT_UPLOADS} />
        <AdverseEventAlerts alerts={ADVERSE_ALERTS} />
      </div>

      {/* Quick Actions */}
      <QuickActions actions={QUICK_ACTIONS} />
    </div>
  );
}

import type { DashboardStat, RecentUpload, AdverseEventAlert, QuickAction } from "./types";

export const DASHBOARD_STATS: DashboardStat[] = [
  { label: "Total Patients", value: 2340, change: "↑ 12% vs last month", iconBg: "bg-blue-100", iconColor: "text-primary" },
  { label: "Documents Processed", value: 8421, change: "↑ 18% vs last month", iconBg: "bg-green-100", iconColor: "text-status-green" },
  { label: "Active Studies", value: 12, change: "↑ 2 new this week", iconBg: "bg-amber-100", iconColor: "text-likely-bg" },
  { label: "Safety Alerts", value: 14, change: "↑ 5 new alerts", iconBg: "bg-red-100", iconColor: "text-severe" },
];

export const RECENT_UPLOADS: RecentUpload[] = [
  { id: "u1", fileName: "clinical_notes_batch_may.pdf", type: "PDF", records: 1240, uploadedDate: "May 18, 2025" },
  { id: "u2", fileName: "surgery_reports_apr.pdf", type: "PDF", records: 842, uploadedDate: "May 17, 2025" },
  { id: "u3", fileName: "discharge_summaries_may.pdf", type: "PDF", records: 1532, uploadedDate: "May 16, 2025" },
  { id: "u4", fileName: "radiology_reports_may.pdf", type: "PDF", records: 2104, uploadedDate: "May 15, 2025" },
  { id: "u5", fileName: "pathology_reports_may.pdf", type: "PDF", records: 903, uploadedDate: "May 14, 2025" },
];

export const ADVERSE_ALERTS: AdverseEventAlert[] = [
  { id: "a1", drugName: "Drug X", symptom: "Dizziness", reportCount: 32, timeframe: "in the last 7 days", severity: "High", trend: [3, 5, 4, 8, 6, 9, 7] },
  { id: "a2", drugName: "Drug Y", symptom: "Skin Rash", reportCount: 18, timeframe: "in the last 7 days", severity: "Medium", trend: [2, 3, 2, 4, 3, 5, 4] },
  { id: "a3", drugName: "BetaBlock-X", symptom: "Nausea", reportCount: 15, timeframe: "in the last 7 days", severity: "Medium", trend: [1, 2, 3, 2, 4, 3, 5] },
  { id: "a4", drugName: "Drug Z", symptom: "Fatigue", reportCount: 7, timeframe: "in the last 7 days", severity: "Low", trend: [1, 1, 2, 1, 2, 1, 2] },
];

export const QUICK_ACTIONS: QuickAction[] = [
  { title: "Upload Records", description: "Import clinical documents", href: "/research/upload", iconBg: "bg-blue-100", icon: "📤" },
  { title: "Run AI Analysis", description: "Extract insights from data", href: "/research/upload", iconBg: "bg-teal-100", icon: "🧠" },
  { title: "Build Cohort", description: "Find patients for studies", href: "/research/cohort", iconBg: "bg-green-100", icon: "👥" },
  { title: "View Studies", description: "Existing research projects", href: "/research/studies", iconBg: "bg-orange-100", icon: "📋" },
];

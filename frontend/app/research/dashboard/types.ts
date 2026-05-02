// Dashboard Overview Types

export interface DashboardStat {
  label: string;
  value: number;
  change: string;
  iconBg: string;
  iconColor: string;
}

export interface RecentUpload {
  id: string;
  fileName: string;
  type: "PDF" | "DOCX" | "TXT" | "CSV";
  records: number;
  uploadedDate: string;
}

export type AlertSeverity = "High" | "Medium" | "Low";

export interface AdverseEventAlert {
  id: string;
  drugName: string;
  symptom: string;
  reportCount: number;
  timeframe: string;
  severity: AlertSeverity;
  trend: number[]; // sparkline data points
}

export interface QuickAction {
  title: string;
  description: string;
  href: string;
  iconBg: string;
  icon: string;
}

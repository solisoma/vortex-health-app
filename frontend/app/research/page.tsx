"use client";

import { useState, useEffect } from "react";
import { API_BASE_URL } from "../lib/api";

import StatsGrid from "../components/dashboard/StatsGrid";
import RecentUploads from "../components/dashboard/RecentUploads";
import RecentStudies from "../components/dashboard/RecentStudies";
import QuickActions from "../components/dashboard/QuickActions";

import type {
  DashboardStat,
  RecentUpload,
  QuickAction,
} from "./dashboard/types";

// Quick Actions are static navigation — no backend dependency
const QUICK_ACTIONS: QuickAction[] = [
  {
    title: "Upload Records",
    description: "Import clinical documents",
    href: "/research/documents",
    iconBg: "bg-blue-100",
    icon: "📤",
  },
  {
    title: "Run AI Analysis",
    description: "Extract insights from data",
    href: "/research/upload",
    iconBg: "bg-teal-100",
    icon: "🧠",
  },
  {
    title: "Build Cohort",
    description: "Find patients for studies",
    href: "/research/cohort",
    iconBg: "bg-green-100",
    icon: "👥",
  },
  {
    title: "View Studies",
    description: "Existing research projects",
    href: "/research/studies",
    iconBg: "bg-orange-100",
    icon: "📋",
  },
];

// ── Types for API responses ───────────────────────────────────────────────────

interface DocumentSummary {
  document_id: string;
  file_name: string | null;
  created_at: string;
}

interface ResearchHistoryItem {
  id: number;
  query_text: string;
  document_ids: string[];
  created_at: string;
}

interface DiagnosisHistoryItem {
  id: number;
  patient_name: string;
  created_at: string;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DashboardHome() {
  const [stats, setStats] = useState<DashboardStat[]>([]);
  const [recentUploads, setRecentUploads] = useState<RecentUpload[]>([]);
  const [recentStudies, setRecentStudies] = useState<ResearchHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        // Fetch all data in parallel
        const [docsRes, researchRes, diagnosisRes] = await Promise.all([
          fetch(`${API_BASE_URL}/documents`).then((r) =>
            r.ok ? (r.json() as Promise<DocumentSummary[]>) : [],
          ),
          fetch(`${API_BASE_URL}/history/research`).then((r) =>
            r.ok ? (r.json() as Promise<ResearchHistoryItem[]>) : [],
          ),
          fetch(`${API_BASE_URL}/history/diagnosis`).then((r) =>
            r.ok ? (r.json() as Promise<DiagnosisHistoryItem[]>) : [],
          ),
        ]);

        // Build stats from real data
        setStats([
          {
            label: "Documents Uploaded",
            value: docsRes.length,
            change:
              docsRes.length > 0
                ? `${docsRes.length} in library`
                : "No documents yet",
            iconBg: "bg-blue-100",
            iconColor: "text-primary",
          },
          {
            label: "Research Studies",
            value: researchRes.length,
            change:
              researchRes.length > 0
                ? `Latest: ${formatRelative(researchRes[0].created_at)}`
                : "No studies yet",
            iconBg: "bg-green-100",
            iconColor: "text-status-green",
          },
          {
            label: "Diagnosis Sessions",
            value: diagnosisRes.length,
            change:
              diagnosisRes.length > 0
                ? `Latest: ${formatRelative(diagnosisRes[0].created_at)}`
                : "No diagnoses yet",
            iconBg: "bg-amber-100",
            iconColor: "text-likely-bg",
          },
          {
            label: "Total Analyses",
            value: researchRes.length + diagnosisRes.length,
            change:
              researchRes.length + diagnosisRes.length > 0
                ? "All-time total"
                : "Get started!",
            iconBg: "bg-purple-100",
            iconColor: "text-purple-600",
          },
        ]);

        // Map documents to RecentUpload format (latest 5)
        setRecentUploads(
          docsRes.slice(0, 5).map((d) => ({
            id: d.document_id,
            fileName: d.file_name ?? d.document_id,
            type: getFileType(d.file_name ?? ""),
            records: 0, // Not available from this endpoint
            uploadedDate: formatDate(d.created_at),
          })),
        );

        // Latest 5 research sessions
        setRecentStudies(researchRes.slice(0, 5));
      } catch (err) {
        console.error("Dashboard load error:", err);
        // Stats remain empty — will show zero state
      } finally {
        setIsLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-text-label">Loading dashboard…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-text-strong">
          Dashboard Overview
        </h1>
        <p className="text-sm text-text-label mt-0.5">
          Welcome to Vortex Health Intelligence
        </p>
      </div>

      {/* Stats cards */}
      <StatsGrid stats={stats} />

      {/* Two columns: Recent Uploads + Recent Studies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentUploads uploads={recentUploads} />
        <RecentStudies studies={recentStudies} />
      </div>

      {/* Quick Actions */}
      <QuickActions actions={QUICK_ACTIONS} />
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getFileType(fileName: string): "PDF" | "DOCX" | "TXT" | "CSV" {
  const ext = (fileName.split(".").pop() ?? "").toLowerCase();
  if (ext === "pdf") return "PDF";
  if (ext === "docx" || ext === "doc") return "DOCX";
  if (ext === "csv") return "CSV";
  return "TXT";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

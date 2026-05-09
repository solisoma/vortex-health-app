"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { BackHeader } from "../../../components/AppHeader";
import { fetchPatientRecords, type DiagnosisSessionSummary } from "../../api";

const SEVERITY_STYLES: Record<string, { badge: string; label: string }> = {
  EMERGENCY: { badge: "bg-severe text-white", label: "🚨 EMERGENCY" },
  URGENT: { badge: "bg-severe text-white", label: "⚠️ URGENT" },
  MODERATE: { badge: "bg-accent text-white", label: "⚠️ MODERATE" },
  MILD: { badge: "bg-status-green text-white", label: "ℹ️ MILD" },
  NONE: { badge: "bg-status-green text-white", label: "✅ NONE" },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PatientRecordsPage() {
  const router = useRouter();
  const params = useParams();
  const patientName = decodeURIComponent(params.patientName as string);

  const [records, setRecords] = useState<DiagnosisSessionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchPatientRecords(patientName);
        setRecords(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load records",
        );
      } finally {
        setIsLoading(false);
      }
    })();
  }, [patientName]);

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <BackHeader title={patientName} />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-8">
        {/* Page Header */}
        <div className="mt-5 mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-primary">
              Diagnosis History
            </h1>
            <p className="text-xs text-text-label mt-0.5">
              All diagnosis sessions for {patientName}
            </p>
          </div>
          {!isLoading && records.length > 0 && (
            <span className="text-xs text-text-muted bg-surface border border-border px-2.5 py-1 rounded-full">
              {records.length} session{records.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-nav-blue/30 border-t-nav-blue rounded-full animate-spin" />
            <span className="ml-3 text-sm text-text-label">
              Loading records...
            </span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="flex items-center gap-3 bg-severe-bg rounded-xl px-4 py-3">
            <svg
              className="w-5 h-5 text-severe shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
            <p className="text-sm text-severe">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && records.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-nav-blue/10 flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-nav-blue/40"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <p className="text-sm font-semibold text-text-body">
              No diagnosis records
            </p>
            <p className="text-xs text-text-label mt-1 max-w-xs">
              No diagnosis sessions found for this patient.
            </p>
          </div>
        )}

        {/* Records List */}
        {!isLoading && records.length > 0 && (
          <div className="flex flex-col gap-2.5">
            {records.map((record) => {
              const severity = record.result_data?.severity;
              const severityStyle = severity
                ? SEVERITY_STYLES[severity]
                : null;

              // Get top condition name if available
              const topCondition =
                record.result_data?.possible_conditions?.[0]?.name;
              const conditionCount =
                record.result_data?.possible_conditions?.length ?? 0;

              return (
                <button
                  key={record.id}
                  onClick={() =>
                    router.push(`/home/records/session/${record.id}`)
                  }
                  className="bg-surface rounded-2xl border border-border shadow-sm p-4 text-left
                    hover:border-nav-blue/40 hover:shadow-md transition-all w-full group"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Session icon */}
                    <div className="w-11 h-11 rounded-xl bg-nav-blue/10 flex items-center justify-center text-xl shrink-0">
                      🩺
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-primary text-sm truncate">
                          {topCondition
                            ? `${topCondition}${conditionCount > 1 ? ` +${conditionCount - 1} more` : ""}`
                            : `Session #${record.id}`}
                        </p>
                        <svg
                          className="w-4 h-4 text-text-label shrink-0 group-hover:text-nav-blue transition-colors"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                      <p className="text-xs text-text-chip mt-0.5">
                        {formatDate(record.created_at)}
                      </p>
                      {topCondition && conditionCount > 1 && (
                        <p className="text-xs text-text-label mt-1">
                          Conditions:{" "}
                          <span className="font-semibold">
                            {record.result_data!.possible_conditions
                              .map((c) => c.name)
                              .join(", ")}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Severity Badge */}
                  {severityStyle && (
                    <div className="mt-2.5 flex justify-end">
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${severityStyle.badge}`}
                      >
                        {severityStyle.label}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

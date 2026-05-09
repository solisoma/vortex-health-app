"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { NavHeader, BottomNav } from "../../components/AppHeader";
import { fetchPatientNames } from "../api";

// Color palette for patient avatars
const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-pink-500",
  "bg-teal-500",
];

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export default function RecordsPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const names = await fetchPatientNames();
        setPatients(names);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load patients",
        );
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  return (
    <div className="flex flex-col min-h-screen bg-page-bg">
      <NavHeader />

      <main className="flex flex-col flex-1 w-full max-w-2xl mx-auto px-4 pt-20 pb-24">
        {/* Page Header */}
        <div className="mt-5 mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-primary">
              Patient Records
            </h1>
            <p className="text-xs text-text-label mt-0.5">
              Select a patient to view their diagnosis history
            </p>
          </div>
          {!isLoading && patients.length > 0 && (
            <span className="text-xs text-text-muted bg-surface border border-border px-2.5 py-1 rounded-full">
              {patients.length} patient{patients.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-nav-blue/30 border-t-nav-blue rounded-full animate-spin" />
            <span className="ml-3 text-sm text-text-label">
              Loading patients...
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
        {!isLoading && !error && patients.length === 0 && (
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
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <p className="text-sm font-semibold text-text-body">
              No patients yet
            </p>
            <p className="text-xs text-text-label mt-1 max-w-xs">
              Run your first AI diagnosis from the home page. Patients will
              appear here automatically.
            </p>
            <button
              onClick={() => router.push("/home")}
              className="mt-4 px-5 py-2 rounded-xl bg-btn-blue text-white text-sm font-semibold
                hover:bg-nav-blue transition-colors shadow-sm"
            >
              Start Diagnosis
            </button>
          </div>
        )}

        {/* Patient List */}
        {!isLoading && patients.length > 0 && (
          <div className="flex flex-col gap-2.5">
            {patients.map((name) => {
              const initials = getInitials(name);
              const color = getAvatarColor(name);
              return (
                <button
                  key={name}
                  onClick={() =>
                    router.push(
                      `/home/records/${encodeURIComponent(name)}`,
                    )
                  }
                  className="bg-surface rounded-2xl border border-border shadow-sm p-4 text-left
                    hover:border-nav-blue/40 hover:shadow-md transition-all w-full group"
                >
                  <div className="flex items-center gap-3.5">
                    {/* Avatar */}
                    <div
                      className={`w-12 h-12 rounded-full ${color} flex items-center justify-center
                        text-white text-sm font-bold shrink-0 shadow-sm`}
                    >
                      {initials}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-primary text-sm truncate">
                        {name}
                      </p>
                      <p className="text-xs text-text-label mt-0.5">
                        Tap to view diagnosis history
                      </p>
                    </div>

                    {/* Arrow */}
                    <svg
                      className="w-5 h-5 text-text-label shrink-0 group-hover:text-nav-blue transition-colors"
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
                </button>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav active="records" />
    </div>
  );
}

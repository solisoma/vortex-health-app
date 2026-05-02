"use client";

import { useState, useMemo } from "react";
import type { PatientRow, SeverityLevel } from "../../research/studies/types";

const SEVERITY_STYLES: Record<SeverityLevel, string> = {
  Mild: "bg-possible-bg text-possible-text",
  Moderate: "bg-likely-bg/20 text-likely-bg",
  Severe: "bg-severe-bg text-severe",
  None: "bg-gray-100 text-text-label",
};

const ITEMS_PER_PAGE_OPTIONS = [10, 20, 50];

interface PatientDataTableProps {
  rows: PatientRow[];
}

export default function PatientDataTable({ rows }: PatientDataTableProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [quoteOpen, setQuoteOpen] = useState<string | null>(null);

  // Filter 
  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.patientId.toLowerCase().includes(q) ||
        r.symptoms.toLowerCase().includes(q) ||
        r.medication.toLowerCase().includes(q),
    );
  }, [rows, search]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / perPage);
  const start = (page - 1) * perPage;
  const pageRows = filtered.slice(start, start + perPage);

  const pageNumbers = useMemo(() => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1, 2, 3);
      if (page > 4) pages.push("...");
      if (page > 3 && page < totalPages - 2) pages.push(page);
      if (page < totalPages - 3) pages.push("...");
      pages.push(totalPages);
    }
    return [...new Set(pages)];
  }, [totalPages, page]);

  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-border">
        <h3 className="text-sm font-bold text-text-strong">
          Extracted Patient Data{" "}
          <span className="font-normal text-text-label">
            (Showing {start + 1} – {Math.min(start + perPage, filtered.length)} of{" "}
            {filtered.length})
          </span>
        </h3>
        <div className="flex items-center gap-2">
          <div className="relative">
            <svg
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-text-label"
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search within results..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-8 pr-3 py-1.5 rounded-lg border border-border bg-page-bg text-xs text-text-body
                placeholder:text-text-label focus:outline-none focus:ring-2 focus:ring-primary/20 w-48"
            />
          </div>
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-text-body hover:bg-page-bg transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {["Patient ID", "Age", "Gender", "Medication", "Symptoms", "Onset Date", "Severity", "Evidence"].map(
                (col) => (
                  <th
                    key={col}
                    className="px-4 py-3 text-left text-xs font-semibold text-text-label whitespace-nowrap"
                  >
                    {col}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr
                key={row.patientId}
                className="border-b border-border/50 hover:bg-page-bg/50 transition-colors"
              >
                <td className="px-4 py-3 font-medium text-text-strong whitespace-nowrap">
                  {row.patientId}
                </td>
                <td className="px-4 py-3 text-text-body">{row.age}</td>
                <td className="px-4 py-3 text-text-body">{row.gender}</td>
                <td className="px-4 py-3 text-text-body whitespace-nowrap">{row.medication}</td>
                <td className="px-4 py-3 text-text-body">{row.symptoms}</td>
                <td className="px-4 py-3 text-text-body whitespace-nowrap">{row.onsetDate}</td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${SEVERITY_STYLES[row.severity]}`}
                  >
                    {row.severity}
                  </span>
                </td>
                <td className="px-4 py-3 relative">
                  <button
                    onClick={() =>
                      setQuoteOpen(quoteOpen === row.patientId ? null : row.patientId)
                    }
                    className="text-xs font-medium text-primary hover:underline whitespace-nowrap"
                  >
                    View Quote
                  </button>
                  {/* Citation popover */}
                  {quoteOpen === row.patientId && (
                    <div className="absolute right-4 top-full mt-1 z-20 w-72 bg-surface border border-border rounded-xl shadow-lg p-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-[11px] font-semibold text-text-label">
                          {row.citation.documentId} — p.{row.citation.pageNumber}
                        </p>
                        <button
                          onClick={() => setQuoteOpen(null)}
                          className="text-text-label hover:text-text-body text-xs"
                        >
                          ✕
                        </button>
                      </div>
                      <p className="text-xs text-text-body leading-relaxed italic">
                        &ldquo;{row.citation.exactQuote}&rdquo;
                      </p>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-border">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-2 py-1 rounded-lg border border-border text-xs text-text-body hover:bg-page-bg disabled:opacity-30 transition-colors"
          >
            &lt;
          </button>
          {pageNumbers.map((n, i) =>
            n === "..." ? (
              <span key={`dots-${i}`} className="px-1 text-xs text-text-label">
                ...
              </span>
            ) : (
              <button
                key={n}
                onClick={() => setPage(n as number)}
                className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                  page === n
                    ? "bg-primary text-white"
                    : "border border-border text-text-body hover:bg-page-bg"
                }`}
              >
                {n}
              </button>
            ),
          )}
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-2 py-1 rounded-lg border border-border text-xs text-text-body hover:bg-page-bg disabled:opacity-30 transition-colors"
          >
            &gt;
          </button>
        </div>
        <select
          value={perPage}
          onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
          className="px-2 py-1.5 rounded-lg border border-border text-xs text-text-body bg-surface focus:outline-none"
        >
          {ITEMS_PER_PAGE_OPTIONS.map((n) => (
            <option key={n} value={n}>{n} / page</option>
          ))}
        </select>
      </div>
    </div>
  );
}

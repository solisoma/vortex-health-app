"use client";

import { useState, useMemo } from "react";

interface DynamicDataTableProps {
  rows: { patient_id: string; extracted_attributes: Record<string, string> }[];
  schema: string[];
}

export default function DynamicDataTable({ rows, schema }: DynamicDataTableProps) {
  const [sortKey, setSortKey] = useState<string>("patient_id");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const columns = useMemo(() => ["patient_id", ...schema], [schema]);

  const filteredRows = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((row) => {
      if (row.patient_id.toLowerCase().includes(q)) return true;
      return Object.values(row.extracted_attributes).some((v) =>
        v?.toLowerCase().includes(q),
      );
    });
  }, [rows, search]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      const aVal =
        sortKey === "patient_id"
          ? a.patient_id
          : (a.extracted_attributes[sortKey] ?? "");
      const bVal =
        sortKey === "patient_id"
          ? b.patient_id
          : (b.extracted_attributes[sortKey] ?? "");
      const cmp = aVal.localeCompare(bVal, undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filteredRows, sortKey, sortDir]);

  const totalPages = Math.ceil(sortedRows.length / pageSize);
  const pageRows = sortedRows.slice((page - 1) * pageSize, page * pageSize);

  function handleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function formatHeader(key: string): string {
    return key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  if (rows.length === 0) {
    return (
      <div className="bg-surface rounded-2xl border border-border shadow-sm p-8 flex flex-col items-center justify-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-goal-selected-bg flex items-center justify-center mb-3">
          <svg className="w-7 h-7 text-primary/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-sm font-semibold text-text-body">No patient data extracted</p>
        <p className="text-xs text-text-label mt-1">This session did not produce tabular data.</p>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div>
          <h3 className="text-sm font-bold text-text-strong">
            Extracted Patient Data
          </h3>
          <p className="text-xs text-text-label mt-0.5">
            {filteredRows.length} of {rows.length} records
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <svg
            className="w-4 h-4 text-text-label absolute left-3 top-1/2 -translate-y-1/2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search records..."
            className="pl-9 pr-3 py-2 rounded-lg bg-page-bg border border-border text-sm text-text-body
              placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20
              focus:border-primary/40 w-48"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-page-bg border-b border-border">
              {columns.map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className="px-4 py-3 text-left text-xs font-semibold text-text-label uppercase tracking-wider
                    cursor-pointer hover:text-primary transition-colors whitespace-nowrap select-none"
                >
                  <span className="flex items-center gap-1">
                    {formatHeader(col)}
                    {sortKey === col && (
                      <svg
                        className={`w-3 h-3 transition-transform ${sortDir === "desc" ? "rotate-180" : ""}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row, idx) => (
              <tr
                key={row.patient_id + idx}
                className="border-b border-border/50 hover:bg-goal-selected-bg/30 transition-colors"
              >
                {columns.map((col) => (
                  <td key={col} className="px-4 py-3 text-text-body whitespace-nowrap">
                    {col === "patient_id" ? (
                      <span className="font-semibold text-primary">
                        {row.patient_id}
                      </span>
                    ) : (
                      row.extracted_attributes[col] ?? "—"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-5 py-3 border-t border-border">
          <p className="text-xs text-text-label">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-text-body bg-page-bg border border-border
                hover:border-primary/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-text-body bg-page-bg border border-border
                hover:border-primary/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

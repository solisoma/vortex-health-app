"use client";

import type { ResearchResultData } from "../../research/studies/api";

interface ExportActionsProps {
  sessionId?: number | null;
  resultData?: ResearchResultData | null;
  queryText?: string;
}

function downloadBlob(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportCSV(resultData: ResearchResultData, sessionId: number) {
  const rows = resultData.data_table ?? [];
  if (rows.length === 0) return;

  // Build columns from all extracted_attributes keys
  const allKeys = new Set<string>();
  rows.forEach((r) => Object.keys(r.extracted_attributes).forEach((k) => allKeys.add(k)));
  const columns = ["patient_id", ...Array.from(allKeys)];

  const header = columns.join(",");
  const body = rows
    .map((r) =>
      columns
        .map((col) => {
          const val = col === "patient_id" ? r.patient_id : (r.extracted_attributes[col] ?? "");
          // Escape CSV values
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(","),
    )
    .join("\n");

  downloadBlob(`${header}\n${body}`, `research_${sessionId}.csv`, "text/csv");
}

export function exportJSON(resultData: ResearchResultData, sessionId: number) {
  const content = JSON.stringify(resultData, null, 2);
  downloadBlob(content, `research_${sessionId}.json`, "application/json");
}

export function exportSummaryTxt(resultData: ResearchResultData, queryText: string, sessionId: number) {
  let content = `Research Report — Session #${sessionId}\n`;
  content += `${"=".repeat(50)}\n\n`;
  content += `QUERY: ${queryText}\n\n`;
  content += `NARRATIVE SUMMARY:\n${resultData.narrative_summary}\n\n`;

  if (resultData.all_citations.length > 0) {
    content += `CITATIONS (${resultData.all_citations.length}):\n`;
    resultData.all_citations.forEach((c, i) => {
      content += `  [${i + 1}] ${c.document_id}, p.${c.page_number}: "${c.exact_quote}"\n`;
    });
    content += "\n";
  }

  if (resultData.data_table && resultData.data_table.length > 0) {
    content += `PATIENTS EXTRACTED: ${resultData.data_table.length}\n`;
  }

  downloadBlob(content, `research_report_${sessionId}.txt`, "text/plain");
}

const EXPORTS = [
  { key: "csv", label: "Export CSV", icon: "📄", color: "text-status-green" },
  { key: "json", label: "Export JSON", icon: "📊", color: "text-status-green" },
  { key: "report", label: "Export Report", icon: "📋", color: "text-primary" },
];

export default function ExportActions({
  sessionId,
  resultData,
  queryText = "",
}: ExportActionsProps) {
  const hasData = resultData != null && sessionId != null;

  function handleExport(key: string) {
    if (!resultData || !sessionId) return;

    switch (key) {
      case "csv":
        exportCSV(resultData, sessionId);
        break;
      case "json":
        exportJSON(resultData, sessionId);
        break;
      case "report":
        exportSummaryTxt(resultData, queryText, sessionId);
        break;
    }
  }

  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5 flex-1">
      <h3 className="text-sm font-bold text-text-strong mb-1">Export Results</h3>
      <p className="text-xs text-text-label mb-4">
        Download the extracted data and insights in your preferred format.
      </p>
      <div className="flex flex-wrap gap-2">
        {EXPORTS.map((e) => (
          <button
            key={e.key}
            onClick={() => handleExport(e.key)}
            disabled={!hasData}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border
              text-xs font-medium text-text-body hover:bg-page-bg hover:border-primary/30
              transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className={e.color}>{e.icon}</span>
            {e.label}
          </button>
        ))}
      </div>
    </div>
  );
}

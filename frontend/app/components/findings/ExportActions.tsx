"use client";

const EXPORTS = [
  { label: "Export CSV", icon: "📄", color: "text-status-green" },
  { label: "Export Excel", icon: "📊", color: "text-status-green" },
  { label: "Export PDF Report", icon: "📕", color: "text-severe" },
  { label: "Export Research Report", icon: "📋", color: "text-primary" },
];

export default function ExportActions() {
  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5 flex-1">
      <h3 className="text-sm font-bold text-text-strong mb-1">Export Results</h3>
      <p className="text-xs text-text-label mb-4">
        Download the extracted data and insights in your preferred format.
      </p>
      <div className="flex flex-wrap gap-2">
        {EXPORTS.map((e) => (
          <button
            key={e.label}
            onClick={() => console.log(`Export: ${e.label}`)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border
              text-xs font-medium text-text-body hover:bg-page-bg hover:border-primary/30
              transition-all"
          >
            <span className={e.color}>{e.icon}</span>
            {e.label}
          </button>
        ))}
      </div>
    </div>
  );
}

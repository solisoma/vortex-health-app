"use client";

import Link from "next/link";
import type { RecentUpload } from "../../research/dashboard/types";

interface RecentUploadsProps {
  uploads: RecentUpload[];
}

export default function RecentUploads({ uploads }: RecentUploadsProps) {
  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm flex-1">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h3 className="text-sm font-bold text-text-strong">Recent Uploads</h3>
        <Link href="/research/upload" className="text-xs font-medium text-primary hover:underline">
          View all
        </Link>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {["File Name", "Type", "Records", "Uploaded"].map((col) => (
                <th key={col} className="px-5 py-2 text-left text-[11px] font-semibold text-text-label uppercase tracking-wider">
                  {col}
                </th>
              ))}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {uploads.map((file) => (
              <tr key={file.id} className="border-b border-border/50 hover:bg-page-bg/50 transition-colors group">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-file-pdf/10 flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 text-file-pdf" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <span className="font-medium text-text-body truncate">{file.fileName}</span>
                  </div>
                </td>
                <td className="px-5 py-3 text-text-label">{file.type}</td>
                <td className="px-5 py-3 text-text-body">{file.records.toLocaleString()}</td>
                <td className="px-5 py-3 text-text-label whitespace-nowrap">{file.uploadedDate}</td>
                <td className="px-5 py-3">
                  <button className="p-1 rounded-lg text-text-label hover:text-text-body hover:bg-page-bg transition-colors opacity-0 group-hover:opacity-100">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <circle cx="12" cy="5" r="1.5" />
                      <circle cx="12" cy="12" r="1.5" />
                      <circle cx="12" cy="19" r="1.5" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

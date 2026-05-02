"use client";

import Link from "next/link";
import type { QuickAction } from "../../research/dashboard/types";

interface QuickActionsProps {
  actions: QuickAction[];
}

export default function QuickActions({ actions }: QuickActionsProps) {
  return (
    <div>
      <h3 className="text-sm font-bold text-text-strong mb-4">Quick Actions</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {actions.map((action) => (
          <Link
            key={action.title}
            href={action.href}
            className="bg-surface rounded-2xl border border-border shadow-sm p-5
              hover:border-primary/30 hover:shadow-md transition-all group"
          >
            <div className={`w-12 h-12 rounded-xl ${action.iconBg} flex items-center justify-center text-xl mb-3`}>
              {action.icon}
            </div>
            <p className="text-sm font-bold text-primary">{action.title}</p>
            <p className="text-xs text-text-label mt-0.5">{action.description}</p>
            <div className="flex items-center gap-1 mt-3 text-primary">
              <svg
                className="w-4 h-4 group-hover:translate-x-1 transition-transform"
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

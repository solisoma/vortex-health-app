"use client";

import Link from "next/link";

const STEPS = [
  {
    title: "View Citations",
    description: "See source evidence",
    href: "/research/citations",
    icon: (
      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    title: "Build Cohort",
    description: "Find eligible patients",
    href: "/research/cohort",
    icon: (
      <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];

export default function NextSteps() {
  return (
    <div className="bg-surface rounded-2xl border border-border shadow-sm p-5 flex-1">
      <h3 className="text-sm font-bold text-text-strong mb-1">Next Steps</h3>
      <p className="text-xs text-text-label mb-4">What would you like to do next?</p>

      <div className="flex flex-col gap-2">
        {STEPS.map((step) => (
          <Link
            key={step.title}
            href={step.href}
            className="flex items-center gap-3 px-4 py-3 rounded-xl border border-border
              hover:border-primary/30 hover:bg-page-bg transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-goal-selected-bg flex items-center justify-center shrink-0">
              {step.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-strong">{step.title}</p>
              <p className="text-xs text-text-label">{step.description}</p>
            </div>
            <svg
              className="w-4 h-4 text-text-label group-hover:text-primary transition-colors shrink-0"
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        ))}
      </div>
    </div>
  );
}

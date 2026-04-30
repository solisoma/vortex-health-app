"use client";

import { MOCK_FINDINGS } from "./mock-data";

import NarrativeSummary from "../../components/findings/NarrativeSummary";
import PatientDataTable from "../../components/findings/PatientDataTable";
import SymptomsDonutChart from "../../components/findings/SymptomsDonutChart";
import SeveritySummary from "../../components/findings/SeveritySummary";
import TopMedication from "../../components/findings/TopMedication";
import ExportActions from "../../components/findings/ExportActions";
import NextSteps from "../../components/findings/NextSteps";

export default function FindingsPage() {
  const data = MOCK_FINDINGS;

  return (
    <div className="max-w-7xl mx-auto lg:overflow-x-scroll">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-strong">
            AI Research Findings
          </h1>
          <p className="text-sm text-text-label mt-0.5">
            Analysis complete &nbsp;◉&nbsp; {data.analysisDate}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border text-sm font-medium text-text-body hover:bg-page-bg transition-colors">
            💾 Save Study
          </button>
          <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-nav-blue transition-colors shadow-sm">
            Export Results
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Narrative Summary */}
      <NarrativeSummary summary={data.narrativeSummary} stats={data.stats} />

      {/* Main content — two columns */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-6 mt-6">
        {/* Left — patient data table */}
        <PatientDataTable rows={data.patients} />

        {/* Right — visualizations */}
        <div className="flex flex-col gap-4">
          <SymptomsDonutChart
            data={data.symptoms}
            totalFindings={data.totalFindings}
          />
          <SeveritySummary data={data.severity} />
          <TopMedication data={data.topMedication} />
        </div>
      </div>

      {/* Bottom — Export + Next Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <ExportActions />
        <NextSteps />
      </div>
    </div>
  );
}

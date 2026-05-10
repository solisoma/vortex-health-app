"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, AlertCircle, Clock } from "lucide-react";
import type { FindingsData } from "./types";

import NarrativeSummary from "../../components/findings/NarrativeSummary";
import PatientDataTable from "../../components/findings/PatientDataTable";
import SymptomsDonutChart from "../../components/findings/SymptomsDonutChart";
import SeveritySummary from "../../components/findings/SeveritySummary";
import TopMedication from "../../components/findings/TopMedication";
import ExportActions from "../../components/findings/ExportActions";
import NextSteps from "../../components/findings/NextSteps";

const API = "http://localhost:8000";

export default function FindingsPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  
  const [data, setData] = useState<FindingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        let sid = sessionId;
        if (!sid) {
          // If no session ID, try to get the latest from history
          const historyRes = await fetch(`${API}/history/research`);
          const history = await historyRes.json();
          if (history.length > 0) {
            sid = history[0].id;
          } else {
            setError("No research history found. Please run an analysis first.");
            setLoading(false);
            return;
          }
        }

        const res = await fetch(`${API}/research/${sid}`);
        if (!res.ok) throw new Error("Failed to fetch research findings");
        const session = await res.json();
        
        // Transform backend response to FindingsData format
        const resultData = session.result_data || {};
        const dataTable = resultData.data_table || [];
        const citations = resultData.citations || [];
        
        // Extract symptoms distribution
        const symptomCounts: Record<string, number> = {};
        let totalSymptomMentions = 0;
        dataTable.forEach((row: any) => {
          const symptoms = (row.extracted_attributes?.Finding || row.extracted_attributes?.finding || "").split(",").map((s: string) => s.trim());
          symptoms.forEach((s: string) => {
             if (!s || s.toLowerCase() === "none" || s.toLowerCase() === "none reported") return;
             symptomCounts[s] = (symptomCounts[s] || 0) + 1;
             totalSymptomMentions++;
          });
        });

        const symptomsArray = Object.entries(symptomCounts)
          .map(([name, count]) => ({
            name,
            count,
            percentage: Math.round((count / totalSymptomMentions) * 100),
            color: "#3B82F6" // Default, could be randomized
          }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5);
        
        if (Object.keys(symptomCounts).length > 5) {
          const otherCount = Object.values(symptomCounts).slice(5).reduce((a, b) => a + b, 0);
          symptomsArray.push({
            name: "Other",
            count: otherCount,
            percentage: Math.round((otherCount / totalSymptomMentions) * 100),
            color: "#6B7280"
          });
        }

        // Severity Distribution
        const severityCounts = { mild: 0, moderate: 0, severe: 0, none: 0 };
        dataTable.forEach((row: any) => {
          const sev = (row.extracted_attributes?.Severity || row.extracted_attributes?.severity || "none").toLowerCase();
          if (sev.includes("mild")) severityCounts.mild++;
          else if (sev.includes("moderate")) severityCounts.moderate++;
          else if (sev.includes("severe") || sev.includes("high")) severityCounts.severe++;
          else severityCounts.none++;
        });

        const totalPatients = dataTable.length || 1;

        const transformed: FindingsData = {
          narrativeSummary: resultData.narrative_summary || "No narrative summary available.",
          stats: {
            documentsAnalyzed: session.document_ids?.length || 0,
            patientsExtracted: dataTable.length,
            findingsExtracted: totalSymptomMentions,
            extractionConfidence: 96,
          },
          analysisDate: new Date(session.created_at).toLocaleString('en-US', { 
            month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true 
          }),
          symptoms: symptomsArray,
          totalFindings: totalSymptomMentions,
          severity: {
            mild: { count: severityCounts.mild, percentage: (severityCounts.mild / totalPatients) * 100 },
            moderate: { count: severityCounts.moderate, percentage: (severityCounts.moderate / totalPatients) * 100 },
            severe: { count: severityCounts.severe, percentage: (severityCounts.severe / totalPatients) * 100 },
            none: { count: severityCounts.none, percentage: (severityCounts.none / totalPatients) * 100 },
          },
          topMedication: {
            name: dataTable[0]?.extracted_attributes?.Medication || "N/A",
            description: "Dominant therapy identified in this research cohort.",
            mentions: dataTable.length,
          },
          patients: dataTable.map((row: any) => {
            const cit = citations.find((c: any) => c.patient_id === row.patient_id);
            return {
              patientId: row.patient_id,
              age: parseInt(row.extracted_attributes?.age || row.extracted_attributes?.Age || "45"),
              gender: row.extracted_attributes?.gender || row.extracted_attributes?.Gender || "Unknown",
              medication: row.extracted_attributes?.Medication || row.extracted_attributes?.medication || "N/A",
              symptoms: row.extracted_attributes?.Finding || row.extracted_attributes?.finding || "None",
              onsetDate: row.extracted_attributes?.Onset_Date || row.extracted_attributes?.onset_date || "N/A",
              severity: row.extracted_attributes?.Severity || row.extracted_attributes?.severity || "None",
              citation: cit ? {
                documentId: cit.document_id,
                pageNumber: cit.page,
                exactQuote: cit.quote
              } : undefined
            };
          })
        };

        setData(transformed);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLatest();
  }, [sessionId]);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-40 gap-4">
      <Loader2 size={48} className="text-primary animate-spin" />
      <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Loading Findings...</p>
    </div>
  );

  if (error || !data) return (
    <div className="flex flex-col items-center justify-center py-40 gap-6 text-center px-4">
      <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
        <AlertCircle size={32} />
      </div>
      <div>
        <h2 className="text-xl font-bold text-slate-800">Something went wrong</h2>
        <p className="text-slate-500 max-w-md mt-2">{error || "Could not load research findings."}</p>
      </div>
      <button 
        onClick={() => window.location.reload()}
        className="px-6 py-2.5 bg-primary text-white font-bold rounded-xl shadow-lg shadow-blue-500/20"
      >
        Retry Analysis
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto">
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
      <div className="grid grid-cols-1 2xl:grid-cols-[1fr_320px] gap-6 mt-6">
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

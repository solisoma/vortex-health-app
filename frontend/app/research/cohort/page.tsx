"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  Search, 
  Bell, 
  HelpCircle, 
  ChevronDown, 
  Plus, 
  X, 
  FileText, 
  MoreVertical,
  Download,
  Bookmark,
  ClipboardList,
  Filter,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  PieChart,
  UserPlus,
  Users,
  Loader2,
  CheckCircle2
} from "lucide-react";
import clsx from "clsx";
import Link from "next/link";

const API = "http://localhost:8000";

export default function CohortBuilderPage() {
  const [step, setStep] = useState(1);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [schema, setSchema] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Criteria State
  const [filters, setFilters] = useState<any[]>([
    { id: 1, field: "Finding", operator: "contains", value: "Nausea" }
  ]);
  const [results, setResults] = useState<any[]>([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [previewSummary, setPreviewSummary] = useState<any>(null);

  // Load history
  useEffect(() => {
    fetch(`${API}/history/research`)
      .then(r => r.json())
      .then(data => {
        const sess = Array.isArray(data) ? data : [];
        setSessions(sess);
        if (sess.length > 0) setSelectedSession(sess[0].id);
      })
      .catch(() => setSessions([]));
  }, []);

  // Load schema
  useEffect(() => {
    if (!selectedSession) return;
    fetch(`${API}/research/${selectedSession}/schema`)
      .then(r => r.json())
      .then(data => setSchema(Array.isArray(data) ? data : []))
      .catch(() => setSchema([]));
  }, [selectedSession]);

  // Preview Cohort
  const updatePreview = useCallback(() => {
    if (!selectedSession) return;
    const filterCriteria = filters.reduce((acc, f) => {
       if (f.field && f.value) acc[f.field] = f.value;
       return acc;
    }, {});

    fetch(`${API}/cohorts/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ research_session_id: selectedSession, filter_criteria: filterCriteria })
    })
    .then(r => r.json())
    .then(data => {
      setTotalMatches(data.total_matches || 0);
      setResults(data.sample || []);
      setPreviewSummary(data.summary || null);
    })
    .catch(err => {
      console.error("Preview error:", err);
      setResults([]);
    });
  }, [selectedSession, filters]);

  useEffect(() => { updatePreview(); }, [updatePreview]);

  // Save Cohort
  const saveCohort = async () => {
    if (!selectedSession) return;
    const name = prompt("Enter cohort name:", `Cohort - ${new Date().toLocaleDateString()}`);
    if (!name) return;

    const filterCriteria = filters.reduce((acc, f) => {
      if (f.field && f.value) acc[f.field] = f.value;
      return acc;
    }, {});

    try {
      const res = await fetch(`${API}/cohorts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description: "Created via Cohort Builder",
          research_session_id: selectedSession,
          filter_criteria: filterCriteria
        })
      });
      if (res.ok) {
        const cohort = await res.ok ? await res.json() : null;
        alert(`Cohort "${name}" saved successfully!`);
        return cohort.id;
      }
    } catch (err) {
      alert("Failed to save cohort.");
    }
  };

  // Export Cohort
  const exportCohort = async (format: string) => {
    // For now, we save first to get an ID, then export
    const cohortId = await saveCohort();
    if (cohortId) {
       window.open(`${API}/cohorts/${cohortId}/export?format=${format}`, "_blank");
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1600px] mx-auto animate-in fade-in duration-500">
      {/* Top Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-4">
            <h1 className="text-[28px] font-bold text-[#0F172A] tracking-tight">Cohort Builder</h1>
            <select 
              value={selectedSession || ""}
              onChange={(e) => setSelectedSession(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold outline-none h-fit mt-1"
            >
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.query_text.substring(0, 40)}...</option>
              ))}
            </select>
          </div>
          <p className="text-sm text-slate-500 mt-1">Build and export patient cohorts for research studies</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={saveCohort}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm active:scale-95"
          >
            <Bookmark size={14} className="text-[#1565C0]" /> Save Cohort
          </button>
          <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm active:scale-95">
            <ClipboardList size={14} className="text-[#1565C0]" /> Load Cohort
          </button>
          <div className="relative group">
            <button className="px-4 py-2 bg-[#1565C0] text-white font-bold text-sm rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2 shadow-sm active:scale-95">
              <Download size={14} /> Export Cohort <ChevronDown size={14} />
            </button>
            <div className="absolute right-0 top-full mt-1 w-40 bg-white border border-slate-200 rounded-xl shadow-xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
               <button onClick={() => exportCohort('csv')} className="w-full px-4 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50">Export as CSV</button>
               <button onClick={() => exportCohort('excel')} className="w-full px-4 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50">Export as Excel</button>
               <button onClick={() => exportCohort('pdf')} className="w-full px-4 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50">Export as PDF</button>
               <button onClick={() => exportCohort('json')} className="w-full px-4 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50">Export as JSON</button>
            </div>
          </div>
        </div>
      </div>

      {/* ... Stepper ... */}
      <div className="flex items-center gap-8 mb-2">
        {/* (Keeping existing stepper code) */}
        <div className="flex items-center gap-3 group cursor-pointer">
          <div className="w-6 h-6 rounded-full bg-[#1565C0] text-white text-[11px] font-bold flex items-center justify-center">1</div>
          <span className="text-xs font-bold text-[#1565C0]">Define Criteria</span>
        </div>
        <div className="h-px w-12 bg-slate-200" />
        <div className="flex items-center gap-3 opacity-40 hover:opacity-100 transition-opacity cursor-pointer">
          <div className="w-6 h-6 rounded-full bg-slate-400 text-white text-[11px] font-bold flex items-center justify-center">2</div>
          <span className="text-xs font-bold text-slate-600">Review Results</span>
        </div>
        <div className="h-px w-12 bg-slate-200" />
        <div className="flex items-center gap-3 opacity-40 hover:opacity-100 transition-opacity cursor-pointer">
          <div className="w-6 h-6 rounded-full bg-slate-400 text-white text-[11px] font-bold flex items-center justify-center">3</div>
          <span className="text-xs font-bold text-slate-600">Export Cohort</span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6">
        
        {/* Left Column: Criteria & Table */}
        <div className="2xl:col-span-8 flex flex-col gap-6">
          
          {/* Criteria Builder Section */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold text-slate-800">Define Your Cohort</h2>
                <p className="text-xs text-slate-500 mt-1">Set inclusion and exclusion criteria to find eligible patients.</p>
              </div>
            </div>

            <div className="p-5 flex flex-col gap-8">
              {/* Inclusion Group */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                  <span className="text-xs font-bold text-slate-800">Inclusion Criteria</span>
                  <span className="text-xs text-slate-400 ml-2">All conditions must be met (AND)</span>
                </div>
                <div className="flex flex-col gap-3">
                  {filters.map((f, i) => (
                    <div key={f.id} className="flex items-center gap-3 group bg-slate-50/50 p-2 rounded-xl border border-slate-100 transition-all hover:bg-white hover:shadow-sm">
                      <select 
                        value={f.field}
                        onChange={(e) => {
                          const nf = [...filters];
                          nf[i].field = e.target.value;
                          setFilters(nf);
                        }}
                        className="w-40 h-10 bg-white border border-slate-200 rounded-lg px-4 text-xs font-bold outline-none focus:border-[#1565C0] transition-all"
                      >
                        <option value="">Select Field</option>
                        {schema.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <select className="w-32 h-10 bg-white border border-slate-200 rounded-lg px-4 text-xs font-bold outline-none focus:border-[#1565C0] transition-all">
                        <option>contains</option>
                        <option>equals</option>
                        <option>exists</option>
                      </select>
                      <input 
                        type="text" 
                        value={f.value}
                        onChange={(e) => {
                          const nf = [...filters];
                          nf[i].value = e.target.value;
                          setFilters(nf);
                        }}
                        className="flex-1 h-10 bg-white border border-slate-200 rounded-lg px-4 text-xs font-bold outline-none focus:border-[#1565C0] transition-all"
                        placeholder="Criteria value..."
                      />
                      <button 
                        onClick={() => setFilters(filters.filter((_, idx) => idx !== i))}
                        className="p-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  <button 
                    onClick={() => setFilters([...filters, { id: Date.now(), field: "", value: "" }])}
                    className="flex items-center gap-2 text-[#1565C0] text-xs font-bold hover:text-blue-800 transition-colors mt-2 ml-1 w-fit"
                  >
                    <Plus size={14} /> Add Inclusion Criterion
                  </button>
                </div>
              </div>

              {/* Exclusion Criteria */}
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                  <span className="text-xs font-bold text-slate-800">Exclusion Criteria</span>
                  <span className="text-xs text-slate-400 ml-2">Any condition must be met (OR)</span>
                </div>
                <div className="flex flex-col gap-3">
                  <CriterionRow type="Diagnosis" operator="Includes" values={["Severe Asthma"]} isChip />
                  <CriterionRow type="Medication History" operator="Includes" values={["Drug Y"]} isChip />
                  <button className="flex items-center gap-2 text-[#1565C0] text-xs font-bold hover:text-blue-800 transition-colors mt-2 ml-1 w-fit">
                    <Plus size={14} /> Add Exclusion Criteria
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Data Table Section */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
              <div className="flex items-center gap-3">
                <h2 className="text-[15px] font-bold text-slate-800">Preview Results</h2>
                <div className="px-2 py-0.5 bg-blue-50 text-[#1565C0] rounded text-[10px] font-black">{totalMatches} Patients Found</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <input type="text" placeholder="Search results..." className="h-9 w-64 bg-white border border-slate-200 rounded-lg pl-9 pr-4 text-xs font-medium outline-none focus:border-[#1565C0] transition-all shadow-sm" />
                </div>
                <button className="w-9 h-9 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-slate-600 shadow-sm"><Filter size={16} /></button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-4 py-3 w-12 text-center">
                      <input type="checkbox" className="rounded border-slate-300 text-[#1565C0] focus:ring-[#1565C0] cursor-pointer" />
                    </th>
                    <th className="px-4 py-3">Patient ID</th>
                    <th className="px-4 py-3">Clinical Data Preview</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[12px] text-slate-700 font-medium">
                  {results.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50 transition-colors group cursor-pointer">
                      <td className="px-4 py-3 text-center">
                        <input type="checkbox" className="rounded border-slate-300 text-[#1565C0] focus:ring-[#1565C0] cursor-pointer" />
                      </td>
                      <td className="px-4 py-3 text-slate-800">{r.label || `P-${r.id}`}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                           {Object.entries(r.data || {}).slice(0, 4).map(([k, v]) => (
                             <div key={k} className="px-2 py-1 bg-slate-50 border border-slate-100 rounded text-[10px] font-bold">
                               <span className="text-slate-400 mr-1 uppercase">{k}:</span> {String(v)}
                             </div>
                           ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="text-[#1565C0] text-[11px] font-semibold hover:underline">View Profile</button>
                          <MoreVertical size={14} className="text-slate-400" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-white">
              <span className="text-[11px] text-slate-500">Showing 1 to {results.length} of {totalMatches} results</span>
            </div>
          </div>
        </div>

        {/* Right Column: Summaries */}
        <div className="2xl:col-span-4 flex flex-col gap-6">
          
          {/* Cohort Summary Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-center gap-3 mb-6">
              <Users size={18} className="text-[#1565C0]" />
              <h3 className="text-[15px] font-bold text-slate-800">Cohort Summary</h3>
            </div>
            
            <div className="flex items-end gap-3 mb-2">
              <span className="text-4xl font-black text-slate-800">{totalMatches}</span>
              <span className="text-xs text-slate-500 mb-1.5">Patients Match Criteria</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#10B981] mb-6">
              <div className="w-4 h-4 rounded-full bg-[#10B981]/10 flex items-center justify-center"><Plus size={10} /></div>
              14 (8.2%) vs previous search
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
                 <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2"><Users size={14} /></div>
                 <span className="text-lg font-bold text-slate-800">{previewSummary?.gender?.female ?? 0}</span>
                 <span className="text-[10px] text-slate-500">Female ({previewSummary?.gender?.female_pct ?? 0}%)</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
                 <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2"><Users size={14} /></div>
                 <span className="text-lg font-bold text-slate-800">{previewSummary?.gender?.male ?? 0}</span>
                 <span className="text-[10px] text-slate-500">Male ({previewSummary?.gender?.male_pct ?? 0}%)</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
                 <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2"><TrendingUp size={14} /></div>
                 <span className="text-lg font-bold text-slate-800">{previewSummary?.avg_age ?? 0}</span>
                 <span className="text-[10px] text-slate-500">Avg Age (Years)</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
                 <div className="w-8 h-8 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-2"><Bell size={14} /></div>
                 <span className="text-lg font-bold text-slate-800">0</span>
                 <span className="text-[10px] text-slate-500">Critical Alerts (0%)</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 font-medium">Data Source</p>
                <p className="text-[11px] text-slate-700 font-bold">Clinical Research Lab</p>
                <p className="text-[10px] text-slate-400">Last updated: May 18, 2025 • 2:45 PM</p>
              </div>
              <span className="px-2 py-1 bg-emerald-50 text-[#10B981] text-[10px] font-bold rounded-md">Up to date</span>
            </div>
          </div>

          {/* Demographics Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Demographics</h3>
            <div className="flex flex-col items-center gap-6">
              <div className="relative w-40 h-40">
                <svg className="w-full h-full rotate-[-90deg]" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="transparent" stroke="#E2E8F0" strokeWidth="12" />
                  {(() => {
                    const dist = previewSummary?.age_distribution || {};
                    const order = ["18-30", "31-45", "46-60", "60+"];
                    const colors = ["#1565C0", "#9333EA", "#10B981", "#F59E0B"];
                    let offset = 0;
                    return order.map((k, i) => {
                      const pctVal = dist[k]?.pct || 0;
                      if (pctVal === 0) return null;
                      const dashArray = 251.2;
                      const dashOffset = dashArray - (dashArray * pctVal) / 100;
                      const rotate = (offset * 3.6) - 0; // 3.6 deg per percent
                      offset += pctVal;
                      return (
                        <circle 
                          key={k}
                          cx="50" cy="50" r="40" 
                          fill="transparent" 
                          stroke={colors[i]} 
                          strokeWidth="12" 
                          strokeDasharray={dashArray} 
                          strokeDashoffset={dashOffset} 
                          className="transition-all duration-1000" 
                          style={{ transform: `rotate(${rotate}deg)`, transformOrigin: '50% 50%' }} 
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                   <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Age Dist.</span>
                </div>
              </div>
              
              <div className="w-full space-y-3">
                 <LegendItem color="#1565C0" label="18 - 30 years" val={`${previewSummary?.age_distribution?.["18-30"]?.count ?? 0} (${previewSummary?.age_distribution?.["18-30"]?.pct ?? 0}%)`} />
                 <LegendItem color="#9333EA" label="31 - 45 years" val={`${previewSummary?.age_distribution?.["31-45"]?.count ?? 0} (${previewSummary?.age_distribution?.["31-45"]?.pct ?? 0}%)`} />
                 <LegendItem color="#10B981" label="46 - 60 years" val={`${previewSummary?.age_distribution?.["46-60"]?.count ?? 0} (${previewSummary?.age_distribution?.["46-60"]?.pct ?? 0}%)`} />
                 <LegendItem color="#F59E0B" label="60+ years" val={`${previewSummary?.age_distribution?.["60+"]?.count ?? 0} (${previewSummary?.age_distribution?.["60+"]?.pct ?? 0}%)`} />
              </div>
            </div>
          </div>

          {/* Cohort Actions Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Cohort Actions</h3>
            <div className="space-y-4">
               <ActionButton icon={<Download size={18} />} title="Export Patient List" desc="Export as CSV, Excel, or PDF" />
               <ActionButton icon={<Plus size={18} />} title="Create New Study" desc="Create a study with this cohort" />
               <ActionButton icon={<PieChart size={18} />} title="Send to AI Analysis" desc="Run analysis on this cohort" />
               <ActionButton icon={<UserPlus size={18} />} title="Add to Existing Study" desc="Add cohort to an existing study" />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function CriterionRow({ type, operator, values, isChip = false }: { type: string, operator: string, values: string[], isChip?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-1 group">
      <div className="w-full sm:w-[160px] px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 flex justify-between items-center cursor-pointer hover:border-[#1565C0] transition-colors">
        {type} <ChevronDown size={14} className="text-slate-400" />
      </div>
      <div className="w-full sm:w-[130px] px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 flex justify-between items-center cursor-pointer hover:border-[#1565C0] transition-colors">
        {operator} <ChevronDown size={14} className="text-slate-400" />
      </div>
      <div className="flex-1 flex flex-wrap gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg min-h-[36px] items-center hover:border-[#1565C0] transition-colors">
        {values.map((v, i) => (
          <span key={i} className={clsx(
            "flex items-center gap-2",
            isChip ? "px-2 py-1 bg-slate-100 text-slate-700 text-[11px] font-medium rounded-md group/chip hover:bg-slate-200 transition-colors cursor-pointer" : "text-xs font-bold text-slate-800"
          )}>
            {v} {isChip && <X size={12} className="text-slate-400 hover:text-red-500" />}
            {!isChip && i < values.length - 1 && values.length > 2 && <span className="font-normal text-slate-400 mx-1">to</span>}
            {!isChip && i === 0 && values.length === 3 && values[2] === "Days" && <span className="font-normal text-slate-400 mx-1"></span>}
          </span>
        ))}
        {values[values.length - 1] === "Years" || values[values.length - 1] === "Days" ? null : null}
      </div>
      <button className="p-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
        <X size={16} />
      </button>
    </div>
  );
}

function LegendItem({ color, label, val }: { color: string, label: string, val: string }) {
  return (
    <div className="flex items-center justify-between w-full">
      <div className="flex items-center gap-3">
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-[11px] font-medium text-slate-600">{label}</span>
      </div>
      <span className="text-[11px] font-bold text-slate-800">{val}</span>
    </div>
  );
}

function ActionButton({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <button className="w-full flex items-start gap-4 p-3 hover:bg-slate-50 rounded-xl border border-transparent hover:border-slate-100 transition-all text-left group">
      <div className="p-2 bg-slate-50 text-slate-400 group-hover:text-[#1565C0] transition-colors rounded-lg">{icon}</div>
      <div>
        <p className="text-[12px] font-bold text-slate-800 mb-0.5">{title}</p>
        <p className="text-[10px] text-slate-500">{desc}</p>
      </div>
    </button>
  );
}

"use client";

import { useState } from "react";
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
  Users
} from "lucide-react";
import clsx from "clsx";

const PATIENTS = [
  { id: "D772", age: 51, gender: "Male", symptoms: "Nausea, Headache", medication: "BetaBlock-X", onset: "May 09, 2025", severity: "Moderate", source: "Note" },
  { id: "C315", age: 38, gender: "Female", symptoms: "Nausea", medication: "BetaBlock-X", onset: "May 11, 2025", severity: "Mild", source: "Note" },
  { id: "E901", age: 29, gender: "Female", symptoms: "Dizziness", medication: "BetaBlock-X", onset: "May 12, 2025", severity: "Mild", source: "Note" },
  { id: "G110", age: 54, gender: "Female", symptoms: "Dizziness, Fatigue", medication: "BetaBlock-X", onset: "May 10, 2025", severity: "Moderate", source: "Note" },
  { id: "J890", age: 60, gender: "Male", symptoms: "Dizziness", medication: "BetaBlock-X", onset: "May 11, 2025", severity: "Mild", source: "Note" },
];

export default function CohortBuilderPage() {
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<"Basic" | "Advanced">("Basic");

  return (
    <div className="flex flex-col gap-6 max-w-[1600px] mx-auto animate-in fade-in duration-500">
      {/* Top Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#0F172A] tracking-tight">Cohort Builder</h1>
          <p className="text-sm text-slate-500 mt-1">Build and export patient cohorts for research studies</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm active:scale-95">
            <Bookmark size={14} className="text-[#1565C0]" /> Save Cohort
          </button>
          <button className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm active:scale-95">
            <ClipboardList size={14} className="text-[#1565C0]" /> Load Cohort
          </button>
          <button className="px-4 py-2 bg-[#1565C0] text-white font-bold text-sm rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2 shadow-sm active:scale-95">
            <Download size={14} /> Export Cohort <ChevronDown size={14} />
          </button>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-8 mb-2">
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
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Column: Criteria & Table */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          
          {/* Criteria Builder Section */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold text-slate-800">Define Your Cohort</h2>
                <p className="text-xs text-slate-500 mt-1">Set inclusion and exclusion criteria to find eligible patients.</p>
              </div>
              <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
                <button 
                  onClick={() => setMode("Basic")}
                  className={clsx("px-4 py-1.5 text-xs font-bold rounded-md transition-all", mode === "Basic" ? "bg-white text-[#1565C0] shadow-sm" : "text-slate-500 hover:text-slate-700")}
                >Basic</button>
                <button 
                  onClick={() => setMode("Advanced")}
                  className={clsx("px-4 py-1.5 text-xs font-bold rounded-md transition-all", mode === "Advanced" ? "bg-white text-[#1565C0] shadow-sm" : "text-slate-500 hover:text-slate-700")}
                >Advanced</button>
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
                  <CriterionRow type="Age" operator="Between" values={["18", "65"]} />
                  <CriterionRow type="Medication" operator="Includes" values={["BetaBlock-X"]} isChip />
                  <CriterionRow type="Symptoms" operator="Includes Any" values={["Dizziness", "Nausea", "Headache"]} isChip />
                  <CriterionRow type="Onset Date" operator="Within" values={["Last", "30", "Days"]} />
                  <button className="flex items-center gap-2 text-[#1565C0] text-xs font-bold hover:text-blue-800 transition-colors mt-2 ml-1 w-fit">
                    <Plus size={14} /> Add Inclusion Criteria
                  </button>
                </div>
              </div>

              {/* Exclusion Group */}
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
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="text-[15px] font-bold text-slate-800">Matching Patients (184)</h2>
              <div className="flex items-center gap-3">
                <div className="relative w-full md:w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Search patients..."
                    className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-[#1565C0]/20 focus:border-[#1565C0] transition-all"
                  />
                </div>
                <button className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 transition-all text-slate-600 flex items-center gap-2 text-xs font-medium">
                  <Filter size={14} /> Filters
                </button>
                <button className="p-1.5 hover:bg-slate-50 text-slate-500 rounded-lg border border-transparent hover:border-slate-200 transition-all">
                  <MoreVertical size={16} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead className="bg-[#F8FAFC] text-slate-500 text-[11px] font-medium border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 w-12 text-center">
                      <input type="checkbox" className="rounded border-slate-300 text-[#1565C0] focus:ring-[#1565C0] cursor-pointer" />
                    </th>
                    <th className="px-4 py-3">Patient ID</th>
                    <th className="px-4 py-3">Age</th>
                    <th className="px-4 py-3">Gender</th>
                    <th className="px-4 py-3">Key Symptoms</th>
                    <th className="px-4 py-3">Medication</th>
                    <th className="px-4 py-3">Onset Date</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3">Data Source</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[12px] text-slate-700 font-medium">
                  {PATIENTS.map((p, idx) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors group cursor-pointer">
                      <td className="px-4 py-3 text-center">
                        <input type="checkbox" className="rounded border-slate-300 text-[#1565C0] focus:ring-[#1565C0] cursor-pointer" />
                      </td>
                      <td className="px-4 py-3 text-slate-800">{p.id}</td>
                      <td className="px-4 py-3">{p.age}</td>
                      <td className="px-4 py-3">{p.gender}</td>
                      <td className="px-4 py-3 text-slate-500 truncate max-w-[150px]">{p.symptoms}</td>
                      <td className="px-4 py-3 text-slate-500">{p.medication}</td>
                      <td className="px-4 py-3 text-slate-500">{p.onset}</td>
                      <td className="px-4 py-3">
                        <span className={clsx(
                          "px-2.5 py-1 rounded-md text-[10px] font-bold",
                          p.severity === "High" ? "bg-red-50 text-red-600" : 
                          p.severity === "Moderate" ? "bg-orange-50 text-orange-600" : "bg-emerald-50 text-emerald-600"
                        )}>
                          {p.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <FileText size={16} className="text-slate-400" />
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
              <span className="text-[11px] text-slate-500">Showing 1 to 10 of 184 results</span>
              <div className="flex items-center gap-2">
                <button className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-30"><ChevronLeft size={14} /></button>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5, "...", 19].map((n, i) => (
                    <button key={i} className={clsx("w-8 h-8 rounded-lg text-[11px] font-bold transition-all", n === 1 ? "bg-[#1565C0] text-white shadow-md shadow-blue-200" : "text-slate-500 hover:bg-slate-50")}>{n}</button>
                  ))}
                </div>
                <button className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50"><ChevronRight size={14} /></button>
                <div className="ml-4 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                  <span className="text-[11px] text-slate-600 font-medium">10 / page</span>
                  <ChevronDown size={14} className="text-slate-400" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Summaries */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          
          {/* Cohort Summary Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-center gap-3 mb-6">
              <Users size={18} className="text-[#1565C0]" />
              <h3 className="text-[15px] font-bold text-slate-800">Cohort Summary</h3>
            </div>
            
            <div className="flex items-end gap-3 mb-2">
              <span className="text-4xl font-black text-slate-800">184</span>
              <span className="text-xs text-slate-500 mb-1.5">Patients Match Criteria</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#10B981] mb-6">
              <div className="w-4 h-4 rounded-full bg-[#10B981]/10 flex items-center justify-center"><Plus size={10} /></div>
              14 (8.2%) vs previous search
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
                 <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2"><Users size={14} /></div>
                 <span className="text-lg font-bold text-slate-800">98</span>
                 <span className="text-[10px] text-slate-500">Female (53.3%)</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
                 <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2"><Users size={14} /></div>
                 <span className="text-lg font-bold text-slate-800">86</span>
                 <span className="text-[10px] text-slate-500">Male (46.7%)</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
                 <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2"><TrendingUp size={14} /></div>
                 <span className="text-lg font-bold text-slate-800">42.3</span>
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
                  {/* 18-30: 15.2% (38.2/251.2) */}
                  <circle cx="50" cy="50" r="40" fill="transparent" stroke="#1565C0" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="251.2" className="transition-all duration-1000" style={{ strokeDashoffset: 251.2 - 38.2 }} />
                  {/* 31-45: 33.7% (84.7/251.2) - starts after 38.2 */}
                  <circle cx="50" cy="50" r="40" fill="transparent" stroke="#9333EA" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="251.2" className="transition-all duration-1000" style={{ strokeDashoffset: 251.2 - 84.7, transform: 'rotate(54.7deg)', transformOrigin: '50% 50%' }} />
                  {/* 46-60: 39.1% (98.2/251.2) - starts after 38.2 + 84.7 = 122.9 */}
                  <circle cx="50" cy="50" r="40" fill="transparent" stroke="#10B981" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="251.2" className="transition-all duration-1000" style={{ strokeDashoffset: 251.2 - 98.2, transform: 'rotate(176deg)', transformOrigin: '50% 50%' }} />
                  {/* 60+: 12.0% (30.1/251.2) - starts after 122.9 + 98.2 = 221.1 */}
                  <circle cx="50" cy="50" r="40" fill="transparent" stroke="#F59E0B" strokeWidth="12" strokeDasharray="251.2" strokeDashoffset="251.2" className="transition-all duration-1000" style={{ strokeDashoffset: 251.2 - 30.1, transform: 'rotate(316deg)', transformOrigin: '50% 50%' }} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                   <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Age Dist.</span>
                </div>
              </div>
              
              <div className="w-full space-y-3">
                 <LegendItem color="#1565C0" label="18 - 30 years" val="28 (15.2%)" />
                 <LegendItem color="#9333EA" label="31 - 45 years" val="62 (33.7%)" />
                 <LegendItem color="#10B981" label="46 - 60 years" val="72 (39.1%)" />
                 <LegendItem color="#F59E0B" label="60+ years" val="22 (12.0%)" />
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

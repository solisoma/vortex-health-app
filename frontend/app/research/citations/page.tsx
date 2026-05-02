"use client";

import { useState } from "react";
import { 
  ChevronLeft, 
  ChevronRight, 
  FileText, 
  ExternalLink, 
  Info, 
  Flag,
  Quote,
  Search,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Download,
  Printer,
  Crosshair,
  Maximize,
  ClipboardList
} from "lucide-react";
import clsx from "clsx";

export default function CitationViewerPage() {
  const [currentPage, setCurrentPage] = useState(12);

  return (
    <div className="flex flex-col gap-6 max-w-[1600px] mx-auto animate-in fade-in duration-500 pb-10">
      
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-[#0F172A] tracking-tight">Citation Viewer</h1>
          <p className="text-sm text-slate-500 mt-1">View original source and exact evidence for this finding</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-[#1565C0] hover:border-[#1565C0] transition-all shadow-sm">
            <ChevronLeft size={18} />
          </button>
          <div className="px-6 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-sm font-bold text-[#0F172A] shadow-sm">
            Finding 5 of 176
          </div>
          <button className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-[#1565C0] hover:border-[#1565C0] transition-all shadow-sm">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="flex items-center -mt-2">
        <button className="flex items-center gap-1 text-sm font-bold text-[#1565C0] hover:underline">
          <ChevronLeft size={16} /> Back to Findings
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Finding Details */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          
          {/* Finding Details Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Finding Details</h3>
            <div className="space-y-5">
              <DetailRow label="Patient ID" value="D772" />
              <DetailRow label="Finding" value="Nausea, Headache" />
              <DetailRow label="Medication" value="BetaBlock-X" />
              <DetailRow label="Onset Date" value="May 09, 2025" />
              <DetailRow label="Severity" value={<span className="px-3 py-1 bg-orange-50 text-orange-600 text-[10px] font-bold rounded-md">Moderate</span>} />
            </div>
          </div>

          {/* Source Document Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Source Document</h3>
            <div className="flex items-center gap-4 mb-5 p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="w-10 h-10 rounded-lg bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                <FileText size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 truncate">clinical_notes_batch_may.pdf</p>
                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-tight">PDF • Page 12 • Uploaded May 18, 2025</p>
              </div>
            </div>
            <button className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 text-[#1565C0] font-bold text-xs rounded-xl hover:bg-slate-50 transition-all">
              Open Document <ExternalLink size={14} />
            </button>
          </div>

          {/* Exact Extracted Quote */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Exact Extracted Quote</h3>
            <div className="p-6 bg-[#F8FAFF] rounded-2xl relative border border-blue-50/50">
              <Quote size={24} className="absolute top-4 left-4 text-blue-200" />
              <p className="text-[13px] text-slate-600 leading-relaxed font-medium relative z-10 pl-6 pr-4">
                Pt is a 51yo male presenting with nausea and headache after taking BetaBlock-X for 3 days. Symptoms started on 05/09/2025. No vomiting reported. Advised to continue monitoring and report if symptoms worsen.
              </p>
              <Quote size={24} className="absolute bottom-4 right-4 text-blue-200 rotate-180" />
            </div>
          </div>

          {/* Extraction Metadata */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Extraction Metadata</h3>
            <div className="space-y-5">
               <DetailRow label="Extracted On" value="May 18, 2025 • 2:45 PM" />
               <DetailRow label="Extracted By" value={<span className="flex items-center gap-2">AI Model • <span className="text-[#10B981]">Vortex AI v2.4</span></span>} />
               <div className="flex flex-col gap-2">
                 <div className="flex items-center justify-between">
                   <span className="text-xs text-slate-400 font-medium">Confidence Score</span>
                   <span className="text-xs font-black text-slate-700">96%</span>
                 </div>
                 <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                   <div className="h-full bg-[#10B981] rounded-full" style={{ width: '96%' }} />
                 </div>
               </div>
               <DetailRow label="Extraction Type" value={<span className="text-[#1565C0] font-bold">Adverse Event Detection</span>} />
            </div>
          </div>

        </div>

        {/* Right Column: Document Preview */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[900px]">
            
            {/* Document Preview Header Title */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
               <h3 className="text-[15px] font-bold text-slate-800">Document Preview</h3>
            </div>

            {/* PDF Toolbar */}
            <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
               <div className="flex items-center gap-1">
                 <button className="p-2 hover:bg-white rounded-lg text-slate-400"><ClipboardList size={18} /></button>
                 <div className="h-4 w-px bg-slate-200 mx-2" />
                 <button className="p-2 hover:bg-white rounded-lg text-slate-400"><Search size={18} /></button>
                 <div className="h-4 w-px bg-slate-200 mx-2" />
                 <button className="p-2 hover:bg-white rounded-lg text-slate-400"><ChevronLeft size={18} className="rotate-90" /></button>
                 <div className="flex items-center gap-3 px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm">
                    <input type="text" className="w-6 text-center text-xs font-black text-[#0F172A] outline-none" defaultValue="12" />
                    <span className="text-[11px] text-slate-400 font-bold">/ 45</span>
                 </div>
                 <button className="p-2 hover:bg-white rounded-lg text-slate-400"><ChevronRight size={18} className="rotate-90" /></button>
               </div>

               <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
                    <button className="p-1.5 hover:bg-slate-50 rounded text-slate-400"><ZoomOut size={16} /></button>
                    <span className="px-3 text-[11px] font-black text-[#0F172A] border-x border-slate-100">125%</span>
                    <button className="p-1.5 hover:bg-slate-50 rounded text-slate-400"><ZoomIn size={16} /></button>
                  </div>
                  <div className="h-4 w-px bg-slate-200 mx-2" />
                  <button className="p-2 hover:bg-white rounded-lg text-slate-400"><Maximize size={18} /></button>
                  <button className="p-2 hover:bg-white rounded-lg text-slate-400"><Search size={18} /></button>
                  <button className="p-2 hover:bg-white rounded-lg text-slate-400"><Crosshair size={18} /></button>
                  <div className="h-4 w-px bg-slate-200 mx-2" />
                  <button className="p-2 hover:bg-white rounded-lg text-slate-400"><Download size={18} /></button>
                  <button className="p-2 hover:bg-white rounded-lg text-slate-400"><Maximize2 size={18} /></button>
               </div>
            </div>

            {/* Viewer Content */}
            <div className="flex flex-1 overflow-hidden relative">
              
              {/* Thumbnail Sidebar */}
              <div className="w-[140px] bg-slate-50/50 border-r border-slate-200 flex flex-col gap-6 p-5 overflow-y-auto no-scrollbar">
                {[10, 11, 12, 13].map((num) => (
                  <div key={num} className="flex flex-col items-center gap-2 group cursor-pointer">
                     <div className={clsx(
                       "w-full aspect-[3/4] bg-white border shadow-sm rounded-sm p-1.5 transition-all",
                       num === 12 ? "border-[#1565C0] ring-4 ring-blue-500/5 shadow-md" : "border-slate-200 hover:border-slate-400"
                     )}>
                        <div className="w-full h-full bg-slate-50/30 flex flex-col gap-2 p-2">
                           <div className="h-1.5 w-full bg-slate-200 rounded-full" />
                           <div className="h-1.5 w-3/4 bg-slate-200 rounded-full" />
                           <div className="h-1.5 w-full bg-slate-200 rounded-full" />
                           <div className="h-1.5 w-1/2 bg-slate-200 rounded-full" />
                           <div className="h-1.5 w-full bg-slate-200 rounded-full" />
                        </div>
                     </div>
                     <span className={clsx("text-[11px] font-black", num === 12 ? "text-[#1565C0]" : "text-slate-400")}>{num}</span>
                  </div>
                ))}
              </div>

              {/* Main Document View */}
              <div className="flex-1 bg-slate-100/30 p-8 overflow-y-auto flex justify-center no-scrollbar">
                 <div className="w-full max-w-[720px] bg-white shadow-2xl min-h-[1000px] p-12 flex flex-col gap-8 border border-slate-100">
                    
                    {/* Document Content */}
                    <div className="flex items-start justify-between border-b border-slate-100 pb-6 mb-2">
                       <div>
                         <h2 className="text-[26px] font-black text-[#0F172A] leading-tight">Patient Visit Note</h2>
                         <p className="text-[13px] text-slate-400 font-bold mt-2">Vortex Medical Systems</p>
                       </div>
                       <div className="text-right">
                         <p className="text-[13px] font-black text-[#0F172A]">Visit Date: 05/09/2025</p>
                         <p className="text-[11px] text-slate-400 font-bold mt-1 uppercase tracking-tight">ID: #VMC-2025-0042</p>
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-y-4 gap-x-12 text-[14px]">
                       <div className="flex items-center gap-2"><span className="font-black text-[#0F172A]">Patient ID:</span> <span className="text-slate-600">D772</span></div>
                       <div className="flex items-center gap-2 justify-end"><span className="font-black text-[#0F172A]">Visit Date:</span> <span className="text-slate-600">05/09/2025</span></div>
                       <div className="flex items-center gap-2"><span className="font-black text-[#0F172A]">Age:</span> <span className="text-slate-600">51</span></div>
                       <div className="flex items-center gap-2 justify-end"><span className="font-black text-[#0F172A]">Gender:</span> <span className="text-slate-600">Male</span></div>
                    </div>

                    <div className="space-y-8 mt-4">
                       <div>
                         <h4 className="text-[11px] font-black text-[#0F172A] uppercase tracking-[0.15em] mb-3">CHIEF COMPLAINT:</h4>
                         <p className="text-[14px] text-slate-700 font-medium">Nausea and headache.</p>
                       </div>

                       <div>
                         <h4 className="text-[11px] font-black text-[#0F172A] uppercase tracking-[0.15em] mb-3">HISTORY OF PRESENT ILLNESS:</h4>
                         <p className="text-[14px] text-slate-700 leading-[1.7] font-medium">
                           <span className="bg-yellow-200/90 px-1 rounded-sm shadow-sm">
                             Pt is a 51yo male presenting with nausea and headache after taking BetaBlock-X for 3 days. Symptoms started on 05/09/2025. No vomiting reported. Advised to continue monitoring and report if symptoms worsen.
                           </span>
                         </p>
                       </div>

                       <div>
                         <h4 className="text-[11px] font-black text-[#0F172A] uppercase tracking-[0.15em] mb-3">RELEVANT MEDICATIONS:</h4>
                         <ul className="list-disc list-inside text-[14px] text-slate-700 space-y-1.5 ml-1 font-medium">
                           <li>BetaBlock-X (started 3 days ago)</li>
                           <li>No other new medications</li>
                         </ul>
                       </div>

                       <div>
                         <h4 className="text-[11px] font-black text-[#0F172A] uppercase tracking-[0.15em] mb-3">ASSESSMENT:</h4>
                         <p className="text-[14px] text-slate-700 font-medium">Possible adverse reaction to BetaBlock-X.</p>
                       </div>

                       <div>
                         <h4 className="text-[11px] font-black text-[#0F172A] uppercase tracking-[0.15em] mb-3">PLAN:</h4>
                         <p className="text-[14px] text-slate-700 font-medium">Continue monitoring. Follow up in 3 days or earlier if needed.</p>
                       </div>
                    </div>

                    <div className="mt-auto pt-12 flex flex-col gap-3 border-t border-slate-100">
                       <p className="text-[11px] font-black text-[#0F172A] italic uppercase tracking-widest">Clinician Signature:</p>
                       <div className="h-12 w-56 border-b border-slate-200 flex items-end pb-1">
                         <span className="text-2xl font-serif italic text-[#1565C0]/50 select-none">Dr. Alan Smith</span>
                       </div>
                    </div>
                 </div>
              </div>
            </div>

            {/* Bottom Citation Bar */}
            <div className="px-6 py-4 bg-blue-50/40 border-t border-blue-100 flex items-center justify-between">
               <div className="flex items-center gap-3 text-[#1565C0]">
                  <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center">
                    <Info size={12} className="text-[#1565C0]" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-600">This citation shows the exact source of the extracted finding to ensure transparency and trust.</span>
               </div>
               <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 bg-white text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-50 transition-all shadow-sm">
                 <Flag size={14} className="text-slate-400" /> Report Issue
               </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string, value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between w-full">
      <span className="text-[13px] font-medium text-slate-400">{label}</span>
      <span className="text-[13px] font-black text-slate-800">{value}</span>
    </div>
  );
}

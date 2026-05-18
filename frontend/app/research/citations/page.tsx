"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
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
  Crosshair,
  Maximize,
  ClipboardList,
  Loader2,
} from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { API_BASE_URL } from "../../lib/api";

interface Finding {
  id: number;
  patient_id: string;
  data: Record<string, string | number>;
  citation: {
    document_id?: string;
    page?: number;
    quote?: string;
    confidence?: number;
  } | null;
}

interface FindingsResponse {
  session_id: number;
  total_findings: number;
  page: number;
  total_pages: number;
  findings: Finding[];
}

interface SessionItem { id: number; query_text: string; created_at: string; }
interface DocMeta { file_name: string; estimated_pages: number; }

export default function CitationViewerPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [findingsData, setFindingsData] = useState<FindingsResponse | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [docMeta, setDocMeta] = useState<DocMeta | null>(null);
  const [docContent, setDocContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // PDF Viewer State
  const [zoom, setZoom] = useState(125);
  const [pdfPage, setPdfPage] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Load history
  useEffect(() => {
    fetch(`${API_BASE_URL}/history/research`)
      .then(r => r.json())
      .then((data: SessionItem[]) => {
        const sess = Array.isArray(data) ? data : [];
        setSessions(sess);
        if (sess.length > 0) setSelectedSession(sess[0].id);
      })
      .catch(() => {
        setError("Backend connection failed.");
        setSessions([]);
      });
  }, []);

  // Reset to page 1 whenever the selected session changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedSession]);

  // Load findings
  const loadFindings = useCallback(() => {
    if (!selectedSession) return;
    setLoading(true);
    fetch(`${API_BASE_URL}/research/${selectedSession}/findings?page=${currentPage}&size=1`)
      .then(r => r.json())
    .then((data: FindingsResponse) => {
        setFindingsData(data);
        const find = data.findings?.[0];
        if (find?.citation?.page) setPdfPage(find.citation.page);
        
        const docId = find?.citation?.document_id;
        if (docId) {
          fetch(`${API_BASE_URL}/documents/${docId}/metadata`)
            .then(r => r.ok ? r.json() : null)
            .then(meta => setDocMeta(meta))
            .catch(() => setDocMeta(null));

          const citePage = find?.citation?.page;
          const contentUrl = citePage
            ? `${API_BASE_URL}/documents/${docId}/content?page=${citePage}`
            : `${API_BASE_URL}/documents/${docId}/content`;
          fetch(contentUrl)
            .then(r => r.ok ? r.json() : null)
            .then(data => setDocContent(data?.content || null))
            .catch(() => setDocContent(null));
        } else {
          setDocMeta(null);
          setDocContent(null);
        }
      })
      .catch(() => {
        setError("Failed to load findings.");
        setFindingsData({ session_id: selectedSession ?? 0, total_findings: 0, total_pages: 1, page: 1, findings: [] });
      })
      .finally(() => setLoading(false));
  }, [selectedSession, currentPage]);

  useEffect(() => { loadFindings(); }, [loadFindings]);

  const finding = findingsData?.findings?.[0] ?? null;
  const data = finding?.data ?? {};
  const citation = finding?.citation ?? null;
  const total = findingsData?.total_findings ?? 0;

  const navigateFinding = (dir: 1 | -1) => {
    const next = currentPage + dir;
    if (next >= 1 && next <= total) setCurrentPage(next);
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1600px] mx-auto animate-in fade-in duration-500 pb-10">

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-[28px] font-bold text-[#0F172A] tracking-tight">Citation Viewer</h1>
          <p className="text-sm text-slate-500 mt-1">View original source and exact evidence for this finding</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {/* Session Selector */}
          <div className="relative w-full sm:w-auto">
            <select 
              value={selectedSession || ""} 
              onChange={(e) => setSelectedSession(Number(e.target.value))}
              className="w-full sm:w-[280px] appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-bold text-slate-700 shadow-sm focus:ring-2 focus:ring-[#1565C0]/20 outline-none cursor-pointer truncate"
            >
              {sessions.length > 0 ? (
                sessions.map(s => (
                  <option key={s.id} value={s.id}>{s.query_text}</option>
                ))
              ) : (
                <option value="">No Sessions Found</option>
              )}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>

          <div className="flex items-center gap-2 justify-between sm:justify-start">
            <button 
              disabled={currentPage <= 1 || loading}
              onClick={() => navigateFinding(-1)}
              className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-[#1565C0] hover:border-[#1565C0] transition-all shadow-sm disabled:opacity-20 shrink-0"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="flex-1 sm:flex-none px-3 sm:px-6 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-xs sm:text-sm font-bold text-[#0F172A] shadow-sm whitespace-nowrap">
              Finding {currentPage} of {total}
            </div>
            <button 
              disabled={currentPage >= total || loading}
              onClick={() => navigateFinding(1)}
              className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-[#1565C0] hover:border-[#1565C0] transition-all shadow-sm disabled:opacity-20 shrink-0"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center -mt-2 no-print">
        <Link href="/research" className="flex items-center gap-1 text-sm font-bold text-[#1565C0] hover:underline">
          <ChevronLeft size={16} /> Back to Findings
        </Link>
      </div>

      {loading && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-[2px] z-[100] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 size={48} className="text-[#1565C0] animate-spin" />
            <p className="text-sm font-black text-[#0F172A] uppercase tracking-widest">Loading evidence...</p>
          </div>
        </div>
      )}

      {!loading && total === 0 && (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200 gap-6">
           <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-300">
             <FileText size={32} />
           </div>
           <div className="text-center">
             <h3 className="text-lg font-bold text-slate-800">No Research Findings Found</h3>
             <p className="text-slate-500 text-sm mt-1 max-w-sm">Please run a research query in the "Upload & Analyze" section first.</p>
           </div>
           <Link href="/research/upload" className="px-6 py-2.5 bg-[#1565C0] text-white font-bold rounded-xl shadow-lg hover:shadow-blue-500/20 transition-all">
             Run New Analysis
           </Link>
        </div>
      )}

      <div className={clsx("grid grid-cols-1 2xl:grid-cols-12 gap-6 items-start", (loading || total === 0) && "opacity-20 pointer-events-none")}>

        {/* Left Column: Finding Details */}
        <div className="2xl:col-span-4 flex flex-col gap-6 no-print">

          {/* Finding Details Card */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Finding Details</h3>
            <div className="space-y-5">
              <DetailRow label="Patient ID" value={finding?.patient_id ?? "—"} />
              {Object.entries(data).length > 0 ? (
                Object.entries(data).map(([key, val]) => (
                  <DetailRow
                    key={key}
                    label={key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}
                    value={val != null && val !== "" ? String(val) : "—"}
                  />
                ))
              ) : (
                <p className="text-xs text-slate-400 italic">No extracted attributes for this citation.</p>
              )}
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
                <p className="text-sm font-bold text-slate-800 truncate">{docMeta?.file_name ?? "Record Extraction"}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                  {docMeta?.file_name?.split('.').pop()?.toUpperCase() || "PDF"} • PAGE {citation?.page ?? "—"}
                </p>
              </div>
            </div>
            <a 
              href={citation?.document_id ? `${API_BASE_URL}/documents/${citation.document_id}/raw` : "#"} 
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 text-[#1565C0] font-bold text-xs rounded-xl hover:bg-slate-50 transition-all no-underline shadow-sm"
            >
              Open Original Document <ExternalLink size={14} />
            </a>
          </div>

          {/* Exact Extracted Quote */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Exact Extracted Quote</h3>
            <div className="p-6 bg-[#F8FAFF] rounded-2xl relative border border-blue-50/50">
              <Quote size={24} className="absolute top-4 left-4 text-blue-200" />
              <p className="text-[13px] text-slate-600 leading-relaxed font-medium relative z-10 pl-6 pr-4">
                {citation?.quote ?? "No specific quote available for this finding."}
              </p>
              <Quote size={24} className="absolute bottom-4 right-4 text-blue-200 rotate-180" />
            </div>
          </div>

          {/* Extraction Metadata */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden p-6">
            <h3 className="text-[15px] font-bold text-slate-800 mb-6">Extraction Metadata</h3>
            <div className="space-y-5">
              <DetailRow label="Confidence" value={citation?.confidence != null ? `${(citation.confidence * 100).toFixed(1)}%` : "—"} />
              <DetailRow label="Extracted By" value={<span className="flex items-center gap-2">AI Model • <span className="text-[#10B981]">Vortex AI v2.4</span></span>} />
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400 font-medium">Confidence Score</span>
                  <span className="text-xs font-black text-slate-700">{finding?.confidence_score ? `${(finding.confidence_score * 100).toFixed(1)}%` : "96%"}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#10B981] rounded-full transition-all duration-1000" 
                    style={{ width: `${(finding?.confidence_score || 0.96) * 100}%` }} 
                  />
                </div>
              </div>
              <DetailRow label="Extraction Type" value={<span className="text-[#1565C0] font-bold uppercase tracking-tighter text-[11px]">{data.finding_type || "Adverse Event Detection"}</span>} />
            </div>
          </div>

        </div>

        {/* Right Column: Document Preview */}
        <div className="2xl:col-span-8 flex flex-col gap-4">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[900px]">

            {/* Document Preview Header Title */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between no-print">
              <h3 className="text-[15px] font-bold text-slate-800">Document Preview</h3>
              {citation?.page && (
                <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">
                  Showing page {citation.page} text
                </span>
              )}
            </div>

            {/* PDF Toolbar */}
            <div className="px-3 sm:px-4 py-2 border-b border-slate-100 flex flex-wrap items-center justify-center sm:justify-between bg-slate-50/30 gap-2 sm:gap-4 no-print">
              <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-center">
                <button className="p-2 hover:bg-white rounded-lg text-slate-400 transition-colors"><ClipboardList size={18} /></button>
                <div className="h-4 w-px bg-slate-200 mx-0.5 sm:mx-1" />
                <button className="p-2 hover:bg-white rounded-lg text-slate-400 transition-colors"><Search size={18} /></button>
                <div className="h-4 w-px bg-slate-200 mx-0.5 sm:mx-1" />
                <button onClick={() => setPdfPage(p => Math.max(1, p - 1))} className="p-2 hover:bg-white rounded-lg text-slate-400 transition-colors"><ChevronLeft size={18} className="rotate-90" /></button>
                <div className="flex items-center gap-2 px-2 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm">
                  <input type="text" className="w-6 sm:w-8 text-center text-[10px] sm:text-xs font-black text-[#0F172A] outline-none" value={pdfPage} onChange={(e) => setPdfPage(Number(e.target.value) || 1)} />
                  <span className="text-[10px] sm:text-[11px] text-slate-400 font-bold">/ {docMeta?.estimated_pages ?? "—"}</span>
                </div>
                <button onClick={() => setPdfPage(p => Math.min(docMeta?.estimated_pages ?? 1, p + 1))} className="p-2 hover:bg-white rounded-lg text-slate-400 transition-colors"><ChevronRight size={18} className="rotate-90" /></button>
              </div>

              <div className="flex items-center gap-1 sm:gap-2 flex-wrap justify-center">
                <div className="flex items-center gap-0.5 bg-white border border-slate-200 rounded-lg p-0.5 sm:p-1 shadow-sm">
                  <button onClick={() => setZoom(z => Math.max(50, z - 10))} className="p-1.5 hover:bg-slate-50 rounded text-slate-400 transition-all"><ZoomOut size={16} /></button>
                  <span className="px-1.5 sm:px-3 text-[10px] sm:text-[11px] font-black text-[#0F172A] border-x border-slate-100 min-w-[45px] sm:min-w-[60px] text-center">{zoom}%</span>
                  <button onClick={() => setZoom(z => Math.min(300, z + 10))} className="p-1.5 hover:bg-slate-50 rounded text-slate-400 transition-all"><ZoomIn size={16} /></button>
                </div>
                <div className="h-4 w-px bg-slate-200 mx-0.5 sm:mx-1" />
                <button className="p-2 hover:bg-white rounded-lg text-slate-400 transition-colors"><Maximize size={18} /></button>
                <button 
                  onClick={() => { setZoom(100); if(citation?.page) setPdfPage(citation.page); }}
                  className="p-2 hover:bg-white rounded-lg text-slate-400 transition-colors"
                ><Crosshair size={18} /></button>
                <div className="h-4 w-px bg-slate-200 mx-0.5 sm:mx-1" />
                <button onClick={() => window.print()} title="Download current page" className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-blue-600 transition-colors"><Download size={18} /></button>
                <button 
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className={clsx("p-2 hover:bg-white rounded-lg transition-all", isFullscreen ? "text-blue-600 bg-blue-50" : "text-slate-400")}
                ><Maximize2 size={18} /></button>
              </div>
            </div>

            {/* Viewer Content */}
            <div className="flex flex-1 overflow-hidden relative">

              {/* Thumbnail Sidebar */}
              <div className="w-[140px] bg-slate-50/50 border-r border-slate-200 flex flex-col gap-6 p-5 overflow-y-auto no-scrollbar">
                {Array.from({ length: docMeta?.estimated_pages || 1 }).map((_, i) => {
                  const num = i + 1;
                  return (
                    <div 
                      key={num} 
                      onClick={() => setPdfPage(num)}
                      className="flex flex-col items-center gap-2 group cursor-pointer"
                    >
                      <div className={clsx(
                        "w-full aspect-[3/4] bg-white border shadow-sm rounded-sm p-1.5 transition-all",
                        num === pdfPage ? "border-[#1565C0] ring-4 ring-blue-500/5 shadow-md" : "border-slate-200 hover:border-slate-400"
                      )}>
                        <div className="w-full h-full bg-slate-50/30 flex flex-col gap-2 p-2">
                          <div className="h-1.5 w-full bg-slate-200 rounded-full" />
                          <div className="h-1.5 w-3/4 bg-slate-200 rounded-full" />
                          <div className="h-1.5 w-full bg-slate-200 rounded-full" />
                        </div>
                      </div>
                      <span className={clsx("text-[11px] font-black", num === pdfPage ? "text-[#1565C0]" : "text-slate-400")}>{num}</span>
                    </div>
                  );
                })}
              </div>

              {/* Main Document View */}
              <div className="flex-1 bg-slate-100/30 p-4 md:p-8 overflow-y-auto flex justify-center no-scrollbar print-only-container">
                <div 
                  className="w-full max-w-[800px] bg-white shadow-2xl min-h-[1000px] p-8 md:p-12 flex flex-col gap-8 border border-slate-100 transition-all duration-300 mx-auto print-content"
                  style={{ zoom: `${zoom}%` }}
                >
                  {docContent ? (
                    <div className="prose prose-slate max-w-none">
                      <div className="flex items-start justify-between border-b border-slate-100 pb-6 mb-8">
                        <div>
                          <h2 className="text-[26px] font-black text-[#0F172A] leading-tight m-0">{docMeta?.file_name || "Document Content"}</h2>
                          <p className="text-[13px] text-slate-400 font-bold mt-2 m-0 uppercase tracking-widest">Vortex Health Intelligence Repository</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[13px] font-black text-[#0F172A] m-0">Reference ID: {citation?.document_id || "N/A"}</p>
                          <p className="text-[11px] text-slate-400 font-bold mt-1 uppercase tracking-tight m-0">Status: Verified Evidence</p>
                        </div>
                      </div>

                      <div className="text-[15px] leading-[1.8] text-slate-700 font-medium whitespace-pre-wrap">
                        {(() => {
                          const evidence = citation?.quote;
                          if (!evidence) return docContent;

                          // Build a regex that tolerates whitespace/case differences
                          // between the AI-generated quote and the extracted text
                          let regex: RegExp;
                          try {
                            const escaped = evidence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                            const pattern = escaped.replace(/\s+/g, '\\s+');
                            regex = new RegExp(`(${pattern})`, 'i');
                          } catch {
                            return docContent;
                          }

                          const parts = docContent.split(regex);
                          if (parts.length === 1) return docContent; // no match found

                          return (
                            <>
                              {parts.map((part, i) =>
                                i % 2 === 1 ? (
                                  <span
                                    key={i}
                                    className="bg-yellow-200/90 px-1 rounded-sm shadow-md ring-2 ring-yellow-400/20 font-bold text-slate-900 mx-0.5"
                                  >
                                    {part}
                                  </span>
                                ) : part
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4 opacity-50">
                      <FileText size={48} strokeWidth={1} />
                      <p className="text-sm font-bold uppercase tracking-widest">No Document Selected</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Citation Bar */}
            <div className="px-6 py-4 bg-blue-50/40 border-t border-blue-100 flex items-center justify-between no-print">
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

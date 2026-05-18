"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Bell,
  Plus,
  X,
  Download,
  Bookmark,
  ClipboardList,
  TrendingUp,
  Users,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";

import { API_BASE_URL } from "../../lib/api";

const PAGE_SIZE = 20;

export default function CohortBuilderPage() {
  const [step, setStep] = useState(1);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [schema, setSchema] = useState<string[]>([]);

  // Criteria
  const [filters, setFilters] = useState<any[]>([]);
  const [exclusions, setExclusions] = useState<any[]>([]);
  const [filtersMode, setFiltersMode] = useState<"AND" | "OR">("AND");
  const [exclusionsMode, setExclusionsMode] = useState<"AND" | "OR">("AND");

  // Step 1 preview
  const [results, setResults] = useState<any[]>([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [previewSummary, setPreviewSummary] = useState<any>(null);

  // Step 2 full review
  const [savedCohortId, setSavedCohortId] = useState<number | null>(null);
  const [savedCohortName, setSavedCohortName] = useState("");
  const [fullResults, setFullResults] = useState<any[]>([]);
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewTotal, setReviewTotal] = useState(0);

  // Load panel
  const [showLoadPanel, setShowLoadPanel] = useState(false);
  const [savedCohorts, setSavedCohorts] = useState<any[]>([]);
  const [confirmDeleteCohortId, setConfirmDeleteCohortId] = useState<number | null>(null);

  // Save feedback
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCohortName, setNewCohortName] = useState("");
  const createResolverRef = useRef<((id: number | null) => void) | null>(null);

  // Load research history
  useEffect(() => {
    fetch(`${API_BASE_URL}/history/research`)
      .then(r => r.json())
      .then(data => {
        const sess = Array.isArray(data) ? data : [];
        setSessions(sess);
        if (sess.length > 0) setSelectedSession(sess[0].id);
      })
      .catch(() => setSessions([]));
  }, []);

  // Reset when session changes
  useEffect(() => {
    if (!selectedSession) return;
    setSavedCohortId(null);
    setSavedCohortName("");
    setStep(1);
    fetch(`${API_BASE_URL}/research/${selectedSession}/schema`)
      .then(r => r.json())
      .then(data => setSchema(Array.isArray(data) ? data : []))
      .catch(() => setSchema([]));
  }, [selectedSession]);

  // Live preview (step 1)
  const updatePreview = useCallback(() => {
    if (!selectedSession) return;
    const filterCriteria = filters
      .filter(f => f.field)
      .map(f => ({ field: f.field, op: f.operator || "equals", value: f.value || "" }));
    const exclusionCriteria = exclusions
      .filter(f => f.field)
      .map(f => ({ field: f.field, op: f.operator || "equals", value: f.value || "" }));
    fetch(`${API_BASE_URL}/cohorts/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        research_session_id: selectedSession,
        filter_criteria: filterCriteria,
        exclusion_criteria: exclusionCriteria,
        filter_mode: filtersMode,
        exclusion_mode: exclusionsMode,
      }),
    })
      .then(r => r.json())
      .then(data => {
        setTotalMatches(data.total_matches || 0);
        setResults(data.sample || []);
        setPreviewSummary(data.summary || null);
      })
      .catch(() => setResults([]));
  }, [selectedSession, filters, exclusions, filtersMode, exclusionsMode]);

  useEffect(() => { updatePreview(); }, [updatePreview]);

  // Load full results for step 2
  const loadFullResults = useCallback(async (cohortId: number, page: number) => {
    const res = await fetch(`${API_BASE_URL}/cohorts/${cohortId}/data?page=${page}&size=${PAGE_SIZE}`);
    const data = await res.json();
    setFullResults(data.items || []);
    setReviewTotal(data.total || 0);
  }, []);

  useEffect(() => {
    if (step === 2 && savedCohortId) {
      loadFullResults(savedCohortId, reviewPage);
    }
  }, [step, savedCohortId, reviewPage, loadFullResults]);

  const buildFilterArray = () =>
    filters.filter(f => f.field).map(f => ({ field: f.field, op: f.operator || "equals", value: f.value || "" }));

  // Show the create modal — returns a Promise that resolves once the user confirms or cancels
  const createNewCohort = (): Promise<number | null> => {
    if (!selectedSession) return Promise.resolve(null);
    setNewCohortName(`Cohort – ${new Date().toLocaleDateString()}`);
    setShowCreateModal(true);
    return new Promise(resolve => { createResolverRef.current = resolve; });
  };

  // Called when user confirms the create modal
  const handleCreateConfirm = async () => {
    if (!newCohortName.trim()) return;
    setShowCreateModal(false);
    setSaveStatus("saving");
    try {
      const res = await fetch(`${API_BASE_URL}/cohorts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCohortName.trim(),
          description: "Created via Cohort Builder",
          research_session_id: selectedSession,
          filter_criteria: buildFilterArray(),
        }),
      });
      if (res.ok) {
        const cohort = await res.json();
        setSavedCohortId(cohort.id);
        setSavedCohortName(cohort.name);
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2500);
        createResolverRef.current?.(cohort.id);
        createResolverRef.current = null;
        return;
      }
    } catch { /* fall through */ }
    setSaveStatus("idle");
    createResolverRef.current?.(null);
    createResolverRef.current = null;
  };

  const handleCreateCancel = () => {
    setShowCreateModal(false);
    createResolverRef.current?.(null);
    createResolverRef.current = null;
  };

  // Update the currently loaded cohort
  const updateExistingCohort = async (): Promise<number | null> => {
    if (!savedCohortId) return null;
    setSaveStatus("saving");
    setShowSaveModal(false);
    try {
      const res = await fetch(`${API_BASE_URL}/cohorts/${savedCohortId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: savedCohortName, filter_criteria: buildFilterArray() }),
      });
      if (res.ok) {
        const cohort = await res.json();
        setSavedCohortName(cohort.name);
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2500);
        return cohort.id;
      }
    } catch { alert("Failed to update cohort."); }
    setSaveStatus("idle");
    return null;
  };

  // Entry point — show modal if cohort is already loaded
  const saveCohort = async (): Promise<number | null> => {
    if (!selectedSession) return null;
    if (savedCohortId) {
      setShowSaveModal(true);
      return null; // modal handles the rest
    }
    return createNewCohort();
  };

  // Export CSV
  const exportCohort = async () => {
    let cohortId = savedCohortId;
    if (!cohortId) cohortId = await createNewCohort();
    if (cohortId) window.open(`${API_BASE_URL}/cohorts/${cohortId}/export?format=csv`, "_blank");
  };

  // Open Load Cohort panel
  const openLoadPanel = async () => {
    const res = await fetch(`${API_BASE_URL}/cohorts`);
    const data = await res.json();
    setSavedCohorts(Array.isArray(data) ? data : []);
    setShowLoadPanel(true);
  };

  // Delete a saved cohort (called after confirmation)
  const handleDeleteCohort = async (cohortId: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/cohorts/${cohortId}`, { method: "DELETE" });
      if (!res.ok) return;
      setSavedCohorts(prev => prev.filter(c => c.id !== cohortId));
      setConfirmDeleteCohortId(null);
      // If this was the loaded cohort, reset state
      if (savedCohortId === cohortId) {
        setSavedCohortId(null);
        setSavedCohortName("");
        setStep(1);
      }
    } catch { /* silently ignore */ }
  };

  // Restore a saved cohort into current state
  const loadCohort = (cohort: any) => {
    setSelectedSession(cohort.research_session_id);
    const criteria = cohort.filter_criteria || [];
    // Handle both new array format [{field,op,value}] and old dict {field:{op,value}}
    const restored = Array.isArray(criteria)
      ? criteria.map((item: any) => ({
          id: Date.now() + Math.random(),
          field: item.field || "",
          operator: item.op || "equals",
          value: item.value || "",
        }))
      : Object.entries(criteria).map(([field, val]: [string, any]) => ({
          id: Date.now() + Math.random(),
          field,
          operator: val?.op || "equals",
          value: val?.value ?? val ?? "",
        }));
    setFilters(restored);
    setExclusions([]);
    setSavedCohortId(cohort.id);
    setSavedCohortName(cohort.name);
    setStep(1);
    setShowLoadPanel(false);
  };

  // Navigate to step 2 — save first if needed
  const goToReview = async () => {
    let id = savedCohortId;
    if (!id) id = await createNewCohort();
    if (id) { setStep(2); setReviewPage(1); }
  };

  // Navigate to step 3
  const goToExport = async () => {
    let id = savedCohortId;
    if (!id) id = await createNewCohort();
    if (id) setStep(3);
  };

  return (
    <div className="flex flex-col gap-6 max-w-[1600px] mx-auto animate-in fade-in duration-500">

      {/* Save / Update modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setShowSaveModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[15px] font-bold text-slate-800">Save Cohort</h3>
              <button onClick={() => setShowSaveModal(false)} className="p-1 text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              You have <strong>"{savedCohortName}"</strong> loaded. What would you like to do?
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={updateExistingCohort}
                className="w-full py-3 bg-[#1565C0] text-white text-sm font-bold rounded-xl hover:bg-blue-700 transition-colors"
              >
                Update "{savedCohortName}"
              </button>
              <button
                onClick={() => { setShowSaveModal(false); createNewCohort(); }}
                className="w-full py-3 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl hover:bg-slate-50 transition-colors"
              >
                Save as New Cohort
              </button>
              <button
                onClick={() => setShowSaveModal(false)}
                className="w-full py-2.5 text-slate-400 text-sm font-medium hover:text-slate-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create new cohort modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={handleCreateCancel}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-[15px] font-bold text-slate-800">Save Cohort</h3>
              <button onClick={handleCreateCancel} className="p-1 text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Give this cohort a name. It will save {totalMatches} matched patient{totalMatches !== 1 ? "s" : ""} with your current criteria.
            </p>
            <input
              type="text"
              value={newCohortName}
              onChange={e => setNewCohortName(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleCreateConfirm()}
              placeholder="Cohort name…"
              autoFocus
              className="w-full h-11 border border-slate-200 rounded-xl px-4 text-sm font-medium text-slate-700 outline-none focus:border-[#1565C0] transition-colors mb-4"
            />
            <div className="flex flex-col gap-3">
              <button
                onClick={handleCreateConfirm}
                disabled={!newCohortName.trim()}
                className="w-full py-3 bg-[#1565C0] text-white text-sm font-bold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Save Cohort
              </button>
              <button
                onClick={handleCreateCancel}
                className="w-full py-2.5 text-slate-400 text-sm font-medium hover:text-slate-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Load Cohort overlay */}
      {showLoadPanel && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={() => setShowLoadPanel(false)}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[15px] font-bold text-slate-800">Load Saved Cohort</h3>
              <button onClick={() => setShowLoadPanel(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            {savedCohorts.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">
                No saved cohorts yet. Build and save a cohort first.
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
                {savedCohorts.map(c => (
                  <div
                    key={c.id}
                    className="flex items-start gap-3 p-3 rounded-xl border border-slate-100 hover:border-[#1565C0] hover:bg-blue-50/40 transition-all group"
                  >
                    <button
                      onClick={() => loadCohort(c)}
                      className="flex items-start gap-3 flex-1 min-w-0 text-left"
                    >
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1565C0] flex items-center justify-center shrink-0 text-xs font-bold">
                        {c.id}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-bold text-slate-800 truncate">{c.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Session #{c.research_session_id} · {new Date(c.created_at).toLocaleDateString()}
                        </p>
                        {Array.isArray(c.filter_criteria) && c.filter_criteria.length > 0 && (
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {c.filter_criteria.length} filter{c.filter_criteria.length !== 1 ? "s" : ""}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] text-[#1565C0] font-bold opacity-0 group-hover:opacity-100 mt-1 shrink-0">
                        Load →
                      </span>
                    </button>
                    {confirmDeleteCohortId === c.id ? (
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => handleDeleteCohort(c.id)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold bg-red-500 text-white hover:bg-red-600 transition-colors"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setConfirmDeleteCohortId(null)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={e => { e.stopPropagation(); setConfirmDeleteCohortId(c.id); }}
                        title="Delete cohort"
                        className="shrink-0 p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-4">
            <h1 className="text-[28px] font-bold text-[#0F172A] tracking-tight">Cohort Builder</h1>
            <select
              value={selectedSession || ""}
              onChange={e => setSelectedSession(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-700 outline-none h-fit mt-1"
            >
              <option value="" disabled>Select research session…</option>
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.query_text?.substring(0, 45)}…</option>
              ))}
            </select>
          </div>
          <p className="text-sm text-slate-500 mt-1">Build and export patient cohorts from research studies</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={saveCohort}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm active:scale-95"
          >
            {saveStatus === "saved"
              ? <><CheckCircle2 size={14} className="text-green-500" /> Saved!</>
              : <><Bookmark size={14} className="text-[#1565C0]" /> Save Cohort</>}
          </button>
          <button
            onClick={openLoadPanel}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 font-bold text-sm rounded-lg hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm active:scale-95"
          >
            <ClipboardList size={14} className="text-[#1565C0]" /> Load Cohort
          </button>
          <button
            onClick={exportCohort}
            className="px-4 py-2 bg-[#1565C0] text-white font-bold text-sm rounded-lg hover:bg-blue-700 transition-all flex items-center gap-2 shadow-sm active:scale-95"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-4 mb-2">
        {[
          { n: 1, label: "Define Criteria", action: () => setStep(1) },
          { n: 2, label: "Review Results", action: goToReview },
          { n: 3, label: "Export Cohort", action: goToExport },
        ].map(({ n, label, action }, idx) => (
          <div key={n} className="flex items-center gap-4">
            {idx > 0 && <div className="h-px w-10 bg-slate-200" />}
            <button
              onClick={action}
              className={`flex items-center gap-2.5 transition-opacity ${step === n ? "" : "opacity-40 hover:opacity-80"}`}
            >
              <div className={`w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center transition-colors ${step === n ? "bg-[#1565C0]" : step > n ? "bg-[#10B981]" : "bg-slate-400"}`}>
                {step > n ? "✓" : n}
              </div>
              <span className={`text-xs font-bold ${step === n ? "text-[#1565C0]" : "text-slate-600"}`}>{label}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Saved banner */}
      {savedCohortName && (
        <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700 font-medium">
          <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
          Cohort <strong className="mx-1">"{savedCohortName}"</strong> saved · {totalMatches} patients matched
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 2xl:grid-cols-12 gap-6">
        <div className="2xl:col-span-8 flex flex-col gap-6">

          {/* ── STEP 1: Define Criteria ── */}
          {step === 1 && (
            <>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h2 className="text-[15px] font-bold text-slate-800">Define Your Cohort</h2>
                  <p className="text-xs text-slate-500 mt-1">Filter patients from the selected research session.</p>
                </div>
                <div className="p-5 flex flex-col gap-8">

                  {/* Empty schema warning */}
                  {selectedSession && schema.length === 0 && (
                    <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
                      <span className="text-base shrink-0">⚠️</span>
                      <span>No patient fields found for this study. Run a research query that extracts structured patient data (e.g. "Extract patient age, gender, diagnosis") so cohort filtering works.</span>
                    </div>
                  )}

                  {/* Inclusion */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
                      <span className="text-xs font-bold text-slate-800">Inclusion Criteria</span>
                      <ModeToggle mode={filtersMode} onChange={setFiltersMode} />
                    </div>
                    <div className="flex flex-col gap-3">
                      {filters.map((f, i) => (
                        <FilterRow
                          key={f.id}
                          filter={f}
                          schema={schema}
                          color="blue"
                          onChange={updated => { const nf = [...filters]; nf[i] = { ...nf[i], ...updated }; setFilters(nf); }}
                          onRemove={() => setFilters(filters.filter((_, idx) => idx !== i))}
                        />
                      ))}
                      <button
                        onClick={() => setFilters([...filters, { id: Date.now(), field: "", operator: "contains", value: "" }])}
                        className="flex items-center gap-2 text-[#1565C0] text-xs font-bold hover:text-blue-800 transition-colors mt-1 ml-1 w-fit"
                      >
                        <Plus size={14} /> Add Inclusion Criterion
                      </button>
                    </div>
                  </div>

                  {/* Exclusion */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                      <span className="text-xs font-bold text-slate-800">Exclusion Criteria</span>
                      <ModeToggle mode={exclusionsMode} onChange={setExclusionsMode} color="red" />
                    </div>
                    <div className="flex flex-col gap-3">
                      {exclusions.map((f, i) => (
                        <FilterRow
                          key={f.id}
                          filter={f}
                          schema={schema}
                          color="red"
                          onChange={updated => { const nf = [...exclusions]; nf[i] = { ...nf[i], ...updated }; setExclusions(nf); }}
                          onRemove={() => setExclusions(exclusions.filter((_, idx) => idx !== i))}
                        />
                      ))}
                      <button
                        onClick={() => setExclusions([...exclusions, { id: Date.now(), field: "", operator: "equals", value: "" }])}
                        className="flex items-center gap-2 text-red-500 text-xs font-bold hover:text-red-700 transition-colors mt-1 ml-1 w-fit"
                      >
                        <Plus size={14} /> Add Exclusion Criterion
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live Preview Table */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
                  <div className="flex items-center gap-3">
                    <h2 className="text-[15px] font-bold text-slate-800">Live Preview</h2>
                    <span className="px-2 py-0.5 bg-blue-50 text-[#1565C0] rounded text-[10px] font-black">{totalMatches} patients</span>
                    <span className="text-[10px] text-slate-400">up to 5 samples shown</span>
                  </div>
                  <button
                    onClick={goToReview}
                    className="px-3 py-1.5 bg-[#1565C0] text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Review All →
                  </button>
                </div>
                {results.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-400">
                    {filters.length === 0 ? "Add criteria above to filter patients." : "No patients match the current criteria."}
                  </div>
                ) : (
                  <PatientTable rows={results} />
                )}
                <div className="p-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500">Showing {results.length} of {totalMatches} patients</span>
                  {totalMatches > 0 && (
                    <button onClick={goToReview} className="text-[11px] text-[#1565C0] font-bold hover:underline">
                      View all {totalMatches} →
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ── STEP 2: Review All Results ── */}
          {step === 2 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
                <div className="flex items-center gap-3">
                  <h2 className="text-[15px] font-bold text-slate-800">All Cohort Patients</h2>
                  <span className="px-2 py-0.5 bg-blue-50 text-[#1565C0] rounded text-[10px] font-black">{reviewTotal} total</span>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => setStep(1)} className="text-xs text-slate-500 hover:text-slate-800 font-medium transition-colors">
                    ← Back to Criteria
                  </button>
                  <button
                    onClick={goToExport}
                    className="px-3 py-1.5 bg-[#1565C0] text-white text-xs font-bold rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Export →
                  </button>
                </div>
              </div>
              {fullResults.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-400">No patient records in this cohort.</div>
              ) : (
                <PatientTable rows={fullResults} />
              )}
              <div className="p-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Page {reviewPage} of {Math.max(1, Math.ceil(reviewTotal / PAGE_SIZE))} · {reviewTotal} patients
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={reviewPage <= 1}
                    onClick={() => setReviewPage(p => p - 1)}
                    className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    disabled={reviewPage >= Math.ceil(reviewTotal / PAGE_SIZE)}
                    onClick={() => setReviewPage(p => p + 1)}
                    className="w-7 h-7 flex items-center justify-center rounded border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: Export ── */}
          {step === 3 && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-100">
                <h2 className="text-[15px] font-bold text-slate-800">Export Cohort</h2>
                <p className="text-xs text-slate-500 mt-1">Download the filtered patient data.</p>
              </div>
              <div className="p-6 flex flex-col gap-4">
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                    <Users size={22} className="text-[#1565C0]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-bold text-slate-800">{savedCohortName || "Cohort"}</p>
                    <p className="text-xs text-slate-500">
                      {totalMatches} patients · {filters.length} inclusion · {exclusions.length} exclusion criteria
                    </p>
                  </div>
                  <span className="px-2 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-bold rounded-md shrink-0">Ready</span>
                </div>

                <button
                  onClick={exportCohort}
                  className="flex items-center justify-center gap-3 w-full py-4 bg-[#1565C0] text-white font-bold text-sm rounded-xl hover:bg-blue-700 transition-colors shadow-md"
                >
                  <Download size={18} /> Download as CSV
                </button>

                <button
                  onClick={() => setStep(2)}
                  className="flex items-center justify-center gap-2 w-full py-3 border border-slate-200 text-slate-600 text-sm font-medium rounded-xl hover:bg-slate-50 transition-colors"
                >
                  ← Back to Review Results
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right column: Summary + Demographics + Actions */}
        <div className="2xl:col-span-4 flex flex-col gap-6">

          {/* Cohort Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-center gap-3 mb-5">
              <Users size={18} className="text-[#1565C0]" />
              <h3 className="text-[15px] font-bold text-slate-800">Cohort Summary</h3>
            </div>
            <div className="flex items-end gap-3 mb-4">
              <span className="text-4xl font-black text-slate-800">{totalMatches}</span>
              <span className="text-xs text-slate-500 mb-1.5">patients match criteria</span>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-5">
              <StatCard icon={<Users size={14} />} color="blue" value={previewSummary?.gender?.female ?? 0} label={`Female (${previewSummary?.gender?.female_pct ?? 0}%)`} />
              <StatCard icon={<Users size={14} />} color="indigo" value={previewSummary?.gender?.male ?? 0} label={`Male (${previewSummary?.gender?.male_pct ?? 0}%)`} />
              <StatCard icon={<TrendingUp size={14} />} color="emerald" value={previewSummary?.avg_age ?? 0} label="Avg Age (yrs)" />
              <StatCard icon={<Bell size={14} />} color="amber" value={filters.length + exclusions.length} label="Active Filters" />
            </div>
            <div className="pt-4 border-t border-slate-100">
              <p className="text-[10px] text-slate-400 font-medium mb-0.5">Research Session</p>
              <p className="text-[11px] text-slate-700 font-bold truncate">
                {sessions.find(s => s.id === selectedSession)?.query_text?.substring(0, 40) ?? "—"}…
              </p>
              {savedCohortId && (
                <span className="inline-block mt-2 px-2 py-0.5 bg-emerald-50 text-[#10B981] text-[10px] font-bold rounded-md">
                  ✓ Saved as "{savedCohortName}"
                </span>
              )}
            </div>
          </div>

          {/* Demographics */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <h3 className="text-[15px] font-bold text-slate-800 mb-5">Age Distribution</h3>
            <div className="flex flex-col items-center gap-5">
              <div className="relative w-36 h-36">
                <svg className="w-full h-full rotate-[-90deg]" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="transparent" stroke="#E2E8F0" strokeWidth="12" />
                  {(() => {
                    const dist = previewSummary?.age_distribution || {};
                    const order = ["18-30", "31-45", "46-60", "60+"];
                    const colors = ["#1565C0", "#9333EA", "#10B981", "#F59E0B"];
                    let offset = 0;
                    return order.map((k, i) => {
                      const pct = dist[k]?.pct || 0;
                      if (pct === 0) return null;
                      const C = 251.2;
                      const el = (
                        <circle key={k} cx="50" cy="50" r="40" fill="transparent"
                          stroke={colors[i]} strokeWidth="12"
                          strokeDasharray={C} strokeDashoffset={C - (C * pct) / 100}
                          className="transition-all duration-700"
                          style={{ transform: `rotate(${offset * 3.6}deg)`, transformOrigin: "50% 50%" }}
                        />
                      );
                      offset += pct;
                      return el;
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Ages</span>
                </div>
              </div>
              <div className="w-full space-y-2">
                {[
                  { k: "18-30", color: "#1565C0", label: "18–30 yrs" },
                  { k: "31-45", color: "#9333EA", label: "31–45 yrs" },
                  { k: "46-60", color: "#10B981", label: "46–60 yrs" },
                  { k: "60+",   color: "#F59E0B", label: "60+ yrs" },
                ].map(({ k, color, label }) => (
                  <LegendItem key={k} color={color} label={label}
                    val={`${previewSummary?.age_distribution?.[k]?.count ?? 0} (${previewSummary?.age_distribution?.[k]?.pct ?? 0}%)`}
                  />
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function FilterRow({
  filter, schema, color, onChange, onRemove,
}: {
  filter: any;
  schema: string[];
  color: "blue" | "red";
  onChange: (u: Partial<{ field: string; operator: string; value: string }>) => void;
  onRemove: () => void;
}) {
  const focus = color === "blue" ? "focus:border-[#1565C0]" : "focus:border-red-400";
  const bg = color === "blue" ? "bg-slate-50/50 border-slate-100" : "bg-red-50/50 border-red-100";
  return (
    <div className={`flex items-center gap-3 group p-2 rounded-xl border transition-all hover:bg-white hover:shadow-sm ${bg}`}>
      <select value={filter.field} onChange={e => onChange({ field: e.target.value })}
        className={`w-40 h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-bold text-slate-700 outline-none transition-all ${focus}`}>
        <option value="">Select Field</option>
        {schema.map(s => <option key={s} value={s}>{s}</option>)}
      </select>
      <select value={filter.operator || "contains"} onChange={e => onChange({ operator: e.target.value })}
        className={`w-28 h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-bold text-slate-700 outline-none transition-all ${focus}`}>
        <option value="contains">contains</option>
        <option value="equals">equals</option>
        <option value="exists">exists</option>
      </select>
      <input type="text" value={filter.value} onChange={e => onChange({ value: e.target.value })}
        placeholder="Value…"
        className={`flex-1 h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-bold text-slate-700 outline-none transition-all ${focus}`}
      />
      <button onClick={onRemove} className="p-2 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
        <X size={16} />
      </button>
    </div>
  );
}

function PatientTable({ rows }: { rows: any[] }) {
  // Derive columns from all rows so every key gets a header
  const columns = Array.from(
    rows.reduce((set, r) => { Object.keys(r.data || {}).forEach(k => set.add(k)); return set; }, new Set<string>())
  ) as string[];

  return (
    <div className="overflow-x-auto">
      <table className="min-w-max w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/60 text-[10px] text-slate-500 uppercase tracking-wider">
            <th className="px-4 py-3 font-bold whitespace-nowrap">Patient</th>
            {columns.map(col => (
              <th key={col} className="px-4 py-3 font-bold whitespace-nowrap">{col}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-[12px] text-slate-700">
          {rows.map(r => (
            <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
              <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">{r.label || `P-${r.id}`}</td>
              {columns.map(col => (
                <td key={col} className="px-4 py-3 text-slate-600 whitespace-nowrap">
                  {r.data?.[col] != null ? String(r.data[col]) : <span className="text-slate-300">—</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatCard({ icon, color, value, label }: { icon: React.ReactNode; color: string; value: number; label: string }) {
  const bg: Record<string, string> = { blue: "bg-blue-50 text-blue-600", indigo: "bg-indigo-50 text-indigo-600", emerald: "bg-emerald-50 text-emerald-600", amber: "bg-amber-50 text-amber-600" };
  return (
    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-col items-center">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center mb-1.5 ${bg[color]}`}>{icon}</div>
      <span className="text-lg font-bold text-slate-800">{value}</span>
      <span className="text-[10px] text-slate-500 text-center leading-tight mt-0.5">{label}</span>
    </div>
  );
}

function LegendItem({ color, label, val }: { color: string; label: string; val: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
        <span className="text-[11px] font-medium text-slate-600">{label}</span>
      </div>
      <span className="text-[11px] font-bold text-slate-800">{val}</span>
    </div>
  );
}

function ModeToggle({
  mode,
  onChange,
  color = "green",
}: {
  mode: "AND" | "OR";
  onChange: (m: "AND" | "OR") => void;
  color?: "green" | "red";
}) {
  const activeClass =
    color === "red"
      ? "bg-red-500 text-white shadow-sm"
      : "bg-[#10B981] text-white shadow-sm";
  const inactiveClass = "text-slate-400 hover:text-slate-600";
  const label = mode === "AND" ? "All must match" : "Any must match";

  return (
    <div className="flex items-center gap-2 ml-1">
      <div className="flex items-center gap-0.5 bg-slate-100 rounded-lg p-0.5">
        <button
          onClick={() => onChange("AND")}
          className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-all ${mode === "AND" ? activeClass : inactiveClass}`}
        >
          AND
        </button>
        <button
          onClick={() => onChange("OR")}
          className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-all ${mode === "OR" ? activeClass : inactiveClass}`}
        >
          OR
        </button>
      </div>
      <span className="text-[10px] text-slate-400">{label}</span>
    </div>
  );
}

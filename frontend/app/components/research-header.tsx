"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  HelpCircle,
  Menu,
  X,
  FileText,
  BookOpen,
  Loader2,
  CheckCircle2,
  XCircle,
  Ban,
  ArrowRight,
} from "lucide-react";
import { useBackgroundTasks } from "../context/background-tasks";
import type { BackgroundTask } from "../context/background-tasks";
import { logoutAction } from "../actions/auth";
import { API_BASE_URL } from "../lib/api";

type SearchItem = {
  type: "document" | "study";
  id: string;
  label: string;
  subtitle: string;
  href: string;
};

interface HeaderProps {
  onToggleSidebar: () => void;
  userName?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const Header = ({ onToggleSidebar, userName = "" }: HeaderProps) => {
  const initials = getInitials(userName);
  const router = useRouter();
  const { tasks, dismissTask } = useBackgroundTasks();

  // ── Search ────────────────────────────────────────────────────────────────
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [allItems, setAllItems] = useState<SearchItem[]>([]);
  const [isLoadingSearch, setIsLoadingSearch] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ── Notifications ─────────────────────────────────────────────────────────
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  // ── Help ──────────────────────────────────────────────────────────────────
  const [helpOpen, setHelpOpen] = useState(false);
  const helpRef = useRef<HTMLDivElement>(null);

  // Notifications = finished tasks (done / error / cancelled)
  const notifications = tasks.filter(
    (t) => t.status === "done" || t.status === "error" || t.status === "cancelled"
  );

  // ── Global keyboard shortcuts ─────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "/" || e.key === "k")) {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setHelpOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node))
        setNotifOpen(false);
      if (helpRef.current && !helpRef.current.contains(e.target as Node))
        setHelpOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Load search data when modal opens ────────────────────────────────────
  useEffect(() => {
    if (!searchOpen) {
      setSearchQuery("");
      setActiveIdx(0);
      return;
    }
    setIsLoadingSearch(true);
    Promise.all([
      fetch(`${API_BASE_URL}/documents`).then((r) => r.json()).catch(() => []),
      fetch(`${API_BASE_URL}/history/research`).then((r) => r.json()).catch(() => []),
    ]).then(([docs, studies]) => {
      const items: SearchItem[] = [
        ...(Array.isArray(docs) ? docs : []).map((d: any) => ({
          type: "document" as const,
          id: d.document_id,
          label: d.file_name || d.document_id,
          subtitle: `Uploaded ${new Date(d.created_at).toLocaleDateString()}`,
          href: "/research/documents",
        })),
        ...(Array.isArray(studies) ? studies : []).map((s: any) => ({
          type: "study" as const,
          id: String(s.id),
          label: s.query_text,
          subtitle: `${s.document_ids?.length ?? 0} doc${s.document_ids?.length !== 1 ? "s" : ""} · ${new Date(s.created_at).toLocaleDateString()}`,
          href: "/research/studies",
        })),
      ];
      setAllItems(items);
      setIsLoadingSearch(false);
    });
    setTimeout(() => searchInputRef.current?.focus(), 50);
  }, [searchOpen]);

  const filtered = searchQuery.trim()
    ? allItems.filter(
        (item) =>
          item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.subtitle.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : allItems.slice(0, 10);

  const handleSelect = useCallback(
    (item: SearchItem) => {
      setSearchOpen(false);
      router.push(item.href);
    },
    [router]
  );

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, filtered.length - 1));
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    }
    if (e.key === "Enter" && filtered[activeIdx]) handleSelect(filtered[activeIdx]);
    if (e.key === "Escape") setSearchOpen(false);
  };

  useEffect(() => {
    setActiveIdx(0);
  }, [searchQuery]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const taskIcon = (task: BackgroundTask) => {
    if (task.status === "done")
      return <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />;
    if (task.status === "error")
      return <XCircle className="w-4 h-4 text-red-500 shrink-0" />;
    if (task.status === "cancelled")
      return <Ban className="w-4 h-4 text-slate-400 shrink-0" />;
    return <Loader2 className="w-4 h-4 text-blue-500 animate-spin shrink-0" />;
  };

  const taskTitle = (task: BackgroundTask) => {
    const kind = task.type === "analysis" ? "Analysis" : "Upload";
    if (task.status === "done") return `${kind} complete`;
    if (task.status === "error") return `${kind} failed`;
    if (task.status === "cancelled") return `${kind} cancelled`;
    return kind;
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <header className="h-16 w-full px-8 flex items-center justify-between border-b border-slate-100 bg-white sticky top-0 z-30">
        {/* Mobile hamburger */}
        <div className="flex items-center md:hidden">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Menu size={20} className="text-slate-500" />
          </button>
        </div>

        {/* Search trigger button */}
        <div className="flex-1 flex justify-center max-w-2xl">
          <button
            onClick={() => setSearchOpen(true)}
            className="relative w-full max-w-lg flex items-center gap-3 pl-12 pr-16 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-400 hover:border-slate-300 hover:bg-slate-50 transition-all text-left"
          >
            <Search size={18} className="absolute left-4 text-slate-400" />
            Search patients, documents, studies...
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-lg shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                Ctrl
              </span>
              <span className="text-[10px] font-bold text-slate-400">/</span>
            </div>
          </button>
        </div>

        {/* Right icons */}
        <div className="flex items-center gap-4">
          {/* ── Notifications ── */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => { setNotifOpen(!notifOpen); setHelpOpen(false); }}
              className="relative p-2.5 rounded-xl hover:bg-slate-50 transition-all group"
            >
              <Bell size={20} className="text-slate-500 group-hover:text-slate-800" />
              {notifications.length > 0 && (
                <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center border-2 border-white">
                  {notifications.length > 9 ? "9+" : notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-800">Notifications</h3>
                  {notifications.length > 0 && (
                    <button
                      onClick={() => notifications.forEach((n) => dismissTask(n.id))}
                      className="text-xs text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      Dismiss all
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                    <p className="text-xs text-slate-400">No new notifications</p>
                    <p className="text-[11px] text-slate-300 mt-1">
                      Completed tasks will appear here
                    </p>
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                    {notifications.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-slate-50 group/notif"
                      >
                        {taskIcon(task)}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-700">
                            {taskTitle(task)}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {task.label}
                          </p>
                          {task.status === "done" && task.type === "analysis" && (
                            <button
                              onClick={() => { router.push("/research/studies"); setNotifOpen(false); }}
                              className="text-[11px] text-blue-500 hover:underline mt-0.5"
                            >
                              View results →
                            </button>
                          )}
                          {task.error && (
                            <p className="text-[11px] text-red-400 mt-0.5 truncate">{task.error}</p>
                          )}
                        </div>
                        <button
                          onClick={() => dismissTask(task.id)}
                          className="p-1 rounded text-slate-300 hover:text-slate-500 opacity-0 group-hover/notif:opacity-100 transition-all shrink-0"
                          aria-label="Dismiss"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Help ── */}
          <div className="relative" ref={helpRef}>
            <button
              onClick={() => { setHelpOpen(!helpOpen); setNotifOpen(false); }}
              className="p-2.5 rounded-xl hover:bg-slate-50 transition-all group"
            >
              <HelpCircle size={20} className="text-slate-500 group-hover:text-slate-800" />
            </button>

            {helpOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100">
                  <h3 className="text-sm font-bold text-slate-800">Help & Shortcuts</h3>
                </div>
                <div className="p-3">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2 mb-2">
                    Keyboard Shortcuts
                  </p>
                  {[
                    { key: "Ctrl + /", label: "Open search" },
                    { key: "Ctrl + K", label: "Open search" },
                    { key: "Esc", label: "Close modals" },
                    { key: "↑ ↓", label: "Navigate results" },
                    { key: "Enter", label: "Select result" },
                  ].map(({ key, label }) => (
                    <div
                      key={key}
                      className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50"
                    >
                      <span className="text-xs text-slate-600">{label}</span>
                      <kbd className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-500">
                        {key}
                      </kbd>
                    </div>
                  ))}

                  <div className="border-t border-slate-100 mt-3 pt-3">
                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest px-2 mb-2">
                      Quick Links
                    </p>
                    {[
                      { href: "/", label: "Vortex Health (landing)" },
                      { href: "/research/upload", label: "Analyze Documents" },
                      { href: "/research/documents", label: "Document Library" },
                      { href: "/research/studies", label: "View Studies" },
                      { href: "/research/cohort", label: "Build Cohort" },
                      { href: "/research/citations", label: "Browse Citations" },
                    ].map(({ href, label }) => (
                      <button
                        key={href}
                        onClick={() => { router.push(href); setHelpOpen(false); }}
                        className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-50 text-left transition-colors"
                      >
                        <span className="text-xs text-slate-600">{label}</span>
                        <ArrowRight size={12} className="text-slate-300" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Avatar + logout */}
          <div className="relative ml-2 group/avatar">
            <button className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-[#0A1E42] flex items-center justify-center text-white text-xs font-black border-2 border-white shadow-md group-hover/avatar:scale-105 transition-all">
                {initials}
              </div>
            </button>
            <div className="absolute right-0 top-full mt-2 w-40 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden opacity-0 invisible group-hover/avatar:opacity-100 group-hover/avatar:visible transition-all">
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-50 transition-colors"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      {/* ── Search modal (command palette) ── */}
      {searchOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />

          {/* Panel */}
          <div className="relative w-full max-w-xl mx-4 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Input row */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100">
              <Search size={18} className="text-slate-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search patients, documents, studies..."
                className="flex-1 text-sm text-slate-700 placeholder:text-slate-400 outline-none bg-transparent"
                autoComplete="off"
              />
              {isLoadingSearch && (
                <Loader2 size={16} className="text-slate-400 animate-spin shrink-0" />
              )}
              <button
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Results */}
            <div className="max-h-96 overflow-y-auto">
              {!isLoadingSearch && filtered.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-slate-400">
                    No results for &ldquo;{searchQuery}&rdquo;
                  </p>
                </div>
              ) : (
                (["document", "study"] as const).map((type) => {
                  const group = filtered.filter((r) => r.type === type);
                  if (!group.length) return null;
                  return (
                    <div key={type}>
                      <div className="px-4 py-2 bg-slate-50/80 sticky top-0">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          {type === "document" ? "Documents" : "Studies"}
                        </span>
                      </div>
                      {group.map((item) => {
                        const globalIdx = filtered.indexOf(item);
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleSelect(item)}
                            onMouseEnter={() => setActiveIdx(globalIdx)}
                            className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                              globalIdx === activeIdx ? "bg-blue-50" : "hover:bg-slate-50"
                            }`}
                          >
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                type === "document"
                                  ? "bg-blue-50 text-blue-500"
                                  : "bg-purple-50 text-purple-500"
                              }`}
                            >
                              {type === "document" ? (
                                <FileText size={16} />
                              ) : (
                                <BookOpen size={16} />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-700 truncate">
                                {item.label}
                              </p>
                              <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>
                            </div>
                            <ArrowRight size={14} className="text-slate-300 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer hints */}
            <div className="flex items-center gap-4 px-4 py-2.5 border-t border-slate-100 bg-slate-50/50">
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[9px]">
                  ↑↓
                </kbd>{" "}
                navigate
              </span>
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[9px]">
                  Enter
                </kbd>{" "}
                select
              </span>
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[9px]">
                  Esc
                </kbd>{" "}
                close
              </span>
              <span className="ml-auto text-[10px] text-slate-400">
                {filtered.length} result{filtered.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

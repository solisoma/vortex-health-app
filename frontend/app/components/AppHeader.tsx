"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Home, Folder, ClipboardList, Stethoscope, BookOpen } from "lucide-react";
import { getSessionAction } from "../actions/auth";

interface NavHeaderProps {
  onNavigate?: (path: string) => void;
}

export function NavHeader({ onNavigate }: NavHeaderProps) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const router = useRouter();

  useEffect(() => {
    getSessionAction().then((session) => {
      if (session) {
        setRole(session.role);
      }
    });
  }, []);

  const handleToggleMode = () => {
    if (role === "both") {
      router.push("/research");
    } else {
      setShowUpgradeModal(true);
    }
  };

  const nav = (path: string) => {
    setOpen(false);
    if (onNavigate) onNavigate(path);
    else router.push(path);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-nav-blue text-white shadow-lg">
      <div className="px-4 py-3.5 flex items-center justify-between max-w-2xl mx-auto">
        <button onClick={() => nav("/home")} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-base">⚕️</div>
          <span className="font-bold tracking-tight text-sm md:text-base">Vortex Health AI</span>
        </button>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="w-2 h-2 rounded-full bg-status-green animate-pulse inline-block" />
            <span className="hidden sm:inline">Offline Mode Active</span>
            <span className="sm:hidden">Offline</span>
          </div>
          
          {/* Quick desktop switch button */}
          <button
            onClick={handleToggleMode}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 hover:border-white/20 transition-all text-xs font-bold text-white shadow-sm"
            title="Switch to Research Workspace"
          >
            <BookOpen size={14} className="opacity-90" />
            <span className="tracking-tight">Research View</span>
          </button>

          <button onClick={() => setOpen(v => !v)} aria-label="Menu"
            className="p-2 rounded-lg hover:bg-white/15 transition-colors">
            <div className="w-5 flex flex-col gap-[5px]">
              <span className={`block h-0.5 bg-white rounded transition-all duration-300 ${open ? "rotate-45 translate-y-[7px]" : ""}`} />
              <span className={`block h-0.5 bg-white rounded transition-all duration-200 ${open ? "opacity-0 scale-x-0" : ""}`} />
              <span className={`block h-0.5 bg-white rounded transition-all duration-300 ${open ? "-rotate-45 -translate-y-[7px]" : ""}`} />
            </div>
          </button>
        </div>
      </div>

      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${open ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>
        <div className="border-t border-white/10 px-4 pb-4 pt-2 flex flex-col gap-1 max-w-2xl mx-auto">
          {[
            { label: "Home", path: "/home" },
            { label: "Patient Documents", path: "/home/documents" },
            { label: "Patient Records", path: "/home/records" },
            { label: "Image Analysis", path: "/home/image-analysis" },
          ].map(item => (
            <button key={item.label} onClick={() => nav(item.path)}
              className="text-left px-4 py-3 rounded-xl text-sm hover:bg-white/10 transition-colors">
              {item.label}
            </button>
          ))}

          {/* Segmented control inside sliding menu */}
          <div className="mt-2 pt-2 border-t border-white/10 px-1 py-1">
            <div className="flex items-center justify-between text-[10px] text-white/50 mb-1.5 uppercase font-bold tracking-wider px-1">
              <span>Workspace Mode</span>
              {role !== "both" && (
                <span className="text-[#10B981] bg-[#10B981]/10 px-1.5 py-0.5 rounded text-[8px] font-bold">LIMITED ACCESS</span>
              )}
            </div>
            <div
              onClick={handleToggleMode}
              className="p-1 rounded-xl bg-white/5 border border-white/10 flex items-center cursor-pointer hover:bg-white/10 transition-all select-none h-9"
            >
              <div className="flex-1 text-center py-1 text-xs font-bold text-white/40 transition-colors">
                Research
              </div>
              <div className="flex-1 text-center py-1 text-xs font-bold text-white bg-white/15 rounded-lg border border-white/5 relative shadow-sm">
                Clinical
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upgrade Restricted Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-all duration-300">
          <div className="relative w-full max-w-sm bg-nav-blue border border-white/10 rounded-3xl p-6 shadow-2xl text-left text-white">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                <BookOpen size={24} className="text-white/80" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">Research Access Required</h3>
                <p className="text-[10px] font-semibold text-white/40">Multi-Role Account Needed</p>
              </div>
            </div>
            
            <p className="text-xs text-white/70 leading-relaxed mb-6">
              Your current account is restricted to the <strong>Clinical Workspace</strong>. To access multi-document analysis, hierarchical RAPTOR tree retrieval, and advanced cohort criteria matching, please register a new account with the <strong>"Both"</strong> role selected.
            </p>
            
            <div className="flex gap-3">
              <Link
                href="/register"
                className="flex-1 py-3 text-center rounded-xl bg-white text-nav-blue font-bold text-xs transition-all active:scale-[0.98] hover:bg-white/90"
              >
                Create Multi-Role
              </Link>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="flex-1 py-3 text-center rounded-xl bg-white/10 hover:bg-white/15 text-white/70 font-bold text-xs transition-all active:scale-[0.98] border border-white/5"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

export function BackHeader({ title, showStatus = true }: { title: string; showStatus?: boolean }) {
  const router = useRouter();
  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-nav-blue text-white shadow-lg">
      <div className="px-4 py-3.5 flex items-center justify-between max-w-2xl mx-auto">
        <button onClick={() => router.back()} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span className="font-semibold text-base">{title}</span>
        </button>
        {showStatus && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="w-2 h-2 rounded-full bg-status-green animate-pulse inline-block" />
            <span>Offline Mode</span>
          </div>
        )}
      </div>
    </header>
  );
}

export function BottomNav({ active }: { active: "home" | "documents" | "records" }) {
  const router = useRouter();
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-surface border-t border-border z-40">
      <div className="flex max-w-2xl mx-auto">
        {[
          { id: "home", label: "Home", icon: <Home size={18} />, path: "/home" },
          { id: "documents", label: "Documents", icon: <Folder size={18} />, path: "/home/documents" },
          { id: "records", label: "Records", icon: <ClipboardList size={18} />, path: "/home/records" },
        ].map(tab => (
          <button key={tab.id} onClick={() => router.push(tab.path)}
            className={`flex-1 py-2.5 flex flex-col items-center gap-0.5 text-xs font-medium transition-colors relative ${active === tab.id ? "text-nav-blue" : "text-text-label"}`}>
            <span className="leading-none">{tab.icon}</span>
            <span>{tab.label}</span>
            {active === tab.id && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-nav-blue rounded-t-full" />}
          </button>
        ))}
      </div>
    </nav>
  );
}

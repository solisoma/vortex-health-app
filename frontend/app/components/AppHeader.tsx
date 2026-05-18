"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface NavHeaderProps {
  onNavigate?: (path: string) => void;
}

export function NavHeader({ onNavigate }: NavHeaderProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const nav = (path: string) => {
    setOpen(false);
    if (onNavigate) onNavigate(path);
    else router.push(path);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-nav-blue text-white shadow-lg">
      <div className="px-4 py-3.5 flex items-center justify-between max-w-2xl mx-auto">
        <button onClick={() => nav("/")} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-base">⚕️</div>
          <span className="font-bold tracking-tight text-sm md:text-base">Vortex Health AI</span>
        </button>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="w-2 h-2 rounded-full bg-status-green animate-pulse inline-block" />
            <span className="hidden sm:inline">Offline Mode Active</span>
            <span className="sm:hidden">Offline</span>
          </div>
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

      <div className={`overflow-hidden transition-all duration-300 ease-in-out ${open ? "max-h-72 opacity-100" : "max-h-0 opacity-0"}`}>
        <div className="border-t border-white/10 px-4 pb-4 pt-2 flex flex-col gap-1 max-w-2xl mx-auto">
          {[
            { label: "🌐  Landing page", path: "/" },
            { label: "🏠  Home", path: "/home" },
            { label: "📁  Patient Documents", path: "/home/documents" },
            { label: "📋  Patient Records", path: "/home/records" },
            { label: "🔬  Image Analysis", path: "/home/image-analysis" },
          ].map(item => (
            <button key={item.label} onClick={() => nav(item.path)}
              className="text-left px-4 py-3 rounded-xl text-sm hover:bg-white/10 transition-colors">
              {item.label}
            </button>
          ))}
        </div>
      </div>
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
          { id: "home", label: "Home", icon: "🏠", path: "/home" },
          { id: "documents", label: "Documents", icon: "📁", path: "/home/documents" },
          { id: "records", label: "Records", icon: "📋", path: "/home/records" },
        ].map(tab => (
          <button key={tab.id} onClick={() => router.push(tab.path)}
            className={`flex-1 py-3 flex flex-col items-center gap-0.5 text-xs font-medium transition-colors relative ${active === tab.id ? "text-nav-blue" : "text-text-label"}`}>
            <span className="text-lg leading-none">{tab.icon}</span>
            <span>{tab.label}</span>
            {active === tab.id && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-nav-blue rounded-t-full" />}
          </button>
        ))}
      </div>
    </nav>
  );
}

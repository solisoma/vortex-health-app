"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Home,
  FileText,
  LayoutGrid,
  ClipboardList,
  Quote,
  ChevronDown,
  ChevronLeft,
  LogOut,
  Search,
} from "lucide-react";
import clsx from "clsx";
import { logoutAction } from "../actions/auth";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const navItems = [
  { name: "Dashboard", href: "/research", icon: Home },
  { name: "Documents", href: "/research/documents", icon: FileText },
  { name: "Analyze", href: "/research/upload", icon: Search },
  { name: "Studies", href: "/research/studies", icon: LayoutGrid },
  { name: "Cohort Builder", href: "/research/cohort", icon: ClipboardList },
  { name: "Citations", href: "/research/citations", icon: Quote },
];

export const Sidebar = ({
  collapsed,
  mobile = false,
  onClose,
  onCollapse,
  userName = "",
  userRole = "",
}: {
  collapsed: boolean;
  mobile?: boolean;
  onClose?: () => void;
  onCollapse?: () => void;
  userName?: string;
  userRole?: string;
}) => {
  const pathname = usePathname();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const initials = getInitials(userName);
  const displayRole = userRole ? userRole.charAt(0).toUpperCase() + userRole.slice(1) : "Researcher";

  return (
    <aside
      className={clsx(
        "bg-[#0A1E42] text-white/70 transition-all duration-300 ease-in-out flex flex-col h-screen w-full shadow-2xl relative z-40",
        collapsed && !mobile ? "w-20" : "w-[260px]",
        mobile && "w-[260px]",
      )}
    >
      {/* Branding — links to marketing / landing */}
      <Link
        href="/"
        onClick={() => {
          if (mobile) onClose?.();
        }}
        className={clsx(
          "h-20 flex items-center px-6 border-b border-white/5 hover:bg-white/5 transition-colors",
          collapsed && !mobile ? "justify-center px-3" : "",
        )}
      >
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 shrink-0">
            <div className="absolute inset-0 bg-[#1565C0] rounded-xl" />
            <div className="absolute inset-0.5 bg-[#0F172A] rounded-full border border-white/10 flex items-center justify-center text-white font-black text-lg">
              V
            </div>
          </div>
          {(!collapsed || mobile) && (
            <div className="flex flex-col">
              <span className="text-xl font-black text-white tracking-tight leading-none uppercase">
                Vortex
              </span>
              <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest mt-1">
                Research
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Nav Section */}
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto no-scrollbar">
        {navItems.map(({ name, href, icon: Icon }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={name}
              href={href}
              onClick={() => {
                if (mobile) onClose?.();
              }}
              className={clsx(
                "flex items-center gap-3 px-3 py-3 rounded-xl transition-all group relative",
                collapsed && !mobile ? "justify-center" : "justify-start",
                isActive
                  ? "bg-[#1565C0] text-white shadow-lg shadow-blue-900/40"
                  : "hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon
                size={20}
                className={clsx(
                  "shrink-0",
                  isActive
                    ? "text-white"
                    : "group-hover:text-white transition-colors",
                )}
              />
              {(!collapsed || mobile) && (
                <span className="text-sm font-black tracking-tight">
                  {name}
                </span>
              )}
              {isActive && !collapsed && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#60A5FA]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile & Workspace */}
      <div className="p-4 border-t border-white/5 space-y-4">
        {/* User Card */}
        <div
          className={clsx(
            "flex items-center gap-3 p-2 rounded-2xl transition-all",
            collapsed && !mobile
              ? "justify-center"
              : "bg-white/5 border border-white/10",
          )}
        >
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-full border-2 border-white/10 bg-[#1565C0] flex items-center justify-center shadow-sm">
              <span className="text-xs font-black text-white">{initials}</span>
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#10B981] border-2 border-[#0A1E42] rounded-full" />
          </div>
          {(!collapsed || mobile) && (
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-black text-white truncate">
                {userName || "User"}
              </p>
              <p className="text-[10px] font-bold text-white/40 truncate">
                {displayRole}
              </p>
            </div>
          )}
          {(!collapsed || mobile) && (
            confirmingLogout ? (
              <div className="flex items-center gap-1.5">
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="text-[10px] font-black text-red-400 hover:text-red-300 transition-colors px-1.5 py-0.5 rounded bg-red-500/10 hover:bg-red-500/20"
                  >
                    Yes
                  </button>
                </form>
                <button
                  onClick={() => setConfirmingLogout(false)}
                  className="text-[10px] font-black text-white/40 hover:text-white/70 transition-colors px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmingLogout(true)}
                className="text-white/20 hover:text-red-400 transition-colors"
              >
                <LogOut size={14} />
              </button>
            )
          )}
        </div>

        {/* Workspace Selector */}
        {(!collapsed || mobile) && (
          <div className="p-3 rounded-xl bg-black/10 border border-white/5 group cursor-pointer hover:bg-black/20 transition-all">
            <p className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-1.5">
              Workspace
            </p>
            <div className="flex items-center justify-between text-xs font-black text-white/80 group-hover:text-white">
              <span className="truncate">Clinical Research Lab</span>
              <ChevronDown size={14} className="text-white/20" />
            </div>
          </div>
        )}

        {/* Collapse Button */}
        <button
          onClick={onCollapse}
          className="w-full flex items-center gap-3 px-3 py-2 text-white/20 hover:text-white transition-all text-[11px] font-black uppercase tracking-widest"
        >
          <ChevronLeft
            size={18}
            className={clsx(
              "transition-transform duration-300",
              collapsed && "rotate-180",
            )}
          />
          {(!collapsed || mobile) && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
};

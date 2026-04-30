"use client";

import { Menu, Search, Bell, HelpCircle } from "lucide-react";

interface HeaderProps {
  onToggleSidebar: () => void;
  title?: string;
  subtitle?: string;
}

export const Header = ({
  onToggleSidebar,
  title = "Research Dashboard",
  subtitle,
}: HeaderProps) => {
  return (
    <header className="h-16 w-full px-6 flex items-center justify-between border-b border-border bg-white/80 backdrop-blur-sm sticky top-0 z-30">
      {/* Left — hamburger + title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-xl hover:bg-page-bg transition-colors"
        >
          <Menu size={20} className="text-text-icon" />
        </button>

        <div>
          <h1 className="text-lg font-bold text-text-strong">{title}</h1>
          {subtitle && (
            <p className="text-xs text-text-label -mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>

      {/* Center — search bar */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-label" />
          <input
            id="global-search"
            type="text"
            placeholder="Search patients, documents, studies..."
            className="w-full pl-9 pr-16 py-2 rounded-xl border border-border bg-page-bg text-sm text-text-body
              placeholder:text-text-label
              focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30
              transition-all"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-text-muted
            bg-surface border border-border rounded px-1.5 py-0.5 font-mono">
            Ctrl /
          </kbd>
        </div>
      </div>

      {/* Right — icons + avatar */}
      <div className="flex items-center gap-1.5">
        {/* Notifications */}
        <button className="relative p-2.5 rounded-xl hover:bg-page-bg transition-colors">
          <Bell size={18} className="text-text-icon" />
          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-severe text-white text-[9px] font-bold flex items-center justify-center">
            12
          </span>
        </button>

        {/* Help */}
        <button className="p-2.5 rounded-xl hover:bg-page-bg transition-colors">
          <HelpCircle size={18} className="text-text-icon" />
        </button>

        {/* User avatar */}
        <button className="ml-1 w-9 h-9 rounded-full bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-shadow">
          SJ
        </button>
      </div>
    </header>
  );
};

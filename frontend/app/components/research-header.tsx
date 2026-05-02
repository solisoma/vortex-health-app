"use client";

import { Search, Bell, HelpCircle, Menu } from "lucide-react";

interface HeaderProps {
  onToggleSidebar: () => void;
  title?: string;
  subtitle?: string;
}

export const Header = ({
  onToggleSidebar,
}: HeaderProps) => {
  return (
    <header className="h-16 w-full px-8 flex items-center justify-between border-b border-slate-100 bg-white sticky top-0 z-30">
      
      {/* Left Section - Spacer or Hamburger for mobile */}
      <div className="flex items-center md:hidden">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <Menu size={20} className="text-slate-500" />
        </button>
      </div>

      {/* Center Section - Search Bar */}
      <div className="flex-1 flex justify-center max-w-2xl">
        <div className="relative w-full max-w-lg group">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#1565C0] transition-colors" />
          <input
            type="text"
            placeholder="Search patients, documents, studies..."
            className="w-full pl-12 pr-16 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-700
              placeholder:text-slate-400
              focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500/20 focus:bg-white
              transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 rounded-lg shadow-sm">
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ctrl</span>
             <span className="text-[10px] font-bold text-slate-400">/</span>
          </div>
        </div>
      </div>

      {/* Right Section - Utility Icons */}
      <div className="flex items-center gap-4">
        {/* Notifications */}
        <button className="relative p-2.5 rounded-xl hover:bg-slate-50 transition-all group">
          <Bell size={20} className="text-slate-500 group-hover:text-slate-800" />
          <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#EF4444] text-white text-[9px] font-black flex items-center justify-center border-2 border-white ring-1 ring-red-100">
            12
          </span>
        </button>

        {/* Help */}
        <button className="p-2.5 rounded-xl hover:bg-slate-50 transition-all group">
          <HelpCircle size={20} className="text-slate-500 group-hover:text-slate-800" />
        </button>

        {/* User Profile */}
        <button className="ml-2 flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-full bg-[#0A1E42] flex items-center justify-center text-white text-xs font-black border-2 border-white shadow-md group-hover:scale-105 transition-all">
            SJ
          </div>
        </button>
      </div>
    </header>
  );
};

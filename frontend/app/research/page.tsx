"use client";

import Link from "next/link";
import { 
  UploadCloud, 
  Users, 
  BookOpen, 
  ArrowRight,
  ClipboardList,
  FileSearch
} from "lucide-react";

export default function ResearchDashboardHome() {
  return (
    <div className="max-w-[1400px] mx-auto animate-in fade-in duration-500">
      <div className="mb-10">
        <h1 className="text-3xl font-black text-[#0F172A] tracking-tight">
          Welcome back, Dr. Johnson
        </h1>
        <p className="text-slate-500 mt-2 text-sm font-medium">
          Manage your clinical research cohorts and AI-powered studies from your central dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ActionCard 
          title="Upload & Analyze" 
          desc="Import new clinical documents and run deep analysis using our Vortex AI models." 
          href="/research/upload" 
          icon={<UploadCloud size={28} />} 
          color="bg-[#1565C0]"
        />
        <ActionCard 
          title="Build a Cohort" 
          desc="Create a custom patient group using smart inclusion and exclusion criteria." 
          href="/research/cohort" 
          icon={<ClipboardList size={28} />} 
          color="bg-[#10B981]"
        />
        <ActionCard 
          title="Review Studies" 
          desc="View and export findings from completed AI analyses and clinical trials." 
          href="/research/studies" 
          icon={<FileSearch size={28} />} 
          color="bg-purple-600"
        />
      </div>
    </div>
  );
}

function ActionCard({ title, desc, href, icon, color }: { title: string; desc: string; href: string; icon: React.ReactNode; color: string }) {
  return (
    <Link 
      href={href} 
      className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 hover:shadow-xl hover:-translate-y-1 transition-all group relative overflow-hidden"
    >
      <div className={`w-16 h-16 rounded-2xl ${color} text-white flex items-center justify-center mb-6 shadow-lg shadow-blue-900/20 group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <h3 className="text-xl font-black text-slate-800 mb-2 group-hover:text-[#1565C0] transition-colors">{title}</h3>
      <p className="text-sm text-slate-500 leading-relaxed font-medium mb-8">
        {desc}
      </p>
      <div className="flex items-center gap-2 text-xs font-black text-[#1565C0] uppercase tracking-widest">
        Open {title.split(' ')[0]} <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
      </div>
    </Link>
  );
}

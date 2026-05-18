"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Sidebar } from "../components/research-sidebar";
import { Header } from "../components/research-header";
import { BackgroundTasksProvider } from "../context/background-tasks";
import TaskTray from "../components/TaskTray";

const PAGE_TITLES: Record<string, { title: string; subtitle?: string }> = {
  "/research": { title: "Research Dashboard" },
  "/research/documents": { title: "Document Library", subtitle: "Upload and manage your clinical documents" },
  "/research/upload": { title: "Analyze Documents", subtitle: "Select documents and run AI-powered analysis" },
  "/research/studies": { title: "AI Research Findings", subtitle: "Analysis complete" },
  "/research/cohort": { title: "Cohort Builder" },
  "/research/citations": { title: "Citations" },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile screen
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleToggle = () => {
    if (isMobile) {
      setMobileOpen(!mobileOpen);
    } else {
      setCollapsed(!collapsed);
    }
  };

  const pageInfo = PAGE_TITLES[pathname] ?? { title: "Research Dashboard" };

  return (
    <BackgroundTasksProvider>
    <div className="min-h-screen bg-page-bg">
      {/* Desktop Sidebar — fixed to viewport */}
      <div
        className={clsx(
          "hidden md:flex fixed top-0 left-0 h-screen z-40 transition-all duration-300 no-print",
          collapsed ? "w-20" : "w-[260px]"
        )}
      >
        <Sidebar
          collapsed={collapsed}
          onCollapse={() => setCollapsed(!collapsed)}
        />
      </div>

      {/* Mobile Sidebar (Always Rendered for Animation) */}
      <div className="md:hidden fixed inset-0 z-50 pointer-events-none">
        {/* Sidebar Container with Slide Animation */}
        <div
          className={clsx(
            "fixed top-0 left-0 h-full w-64 shadow-2xl transition-transform duration-300 ease-in-out pointer-events-auto",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <Sidebar
            collapsed={false}
            mobile
            onClose={() => setMobileOpen(false)}
          />
        </div>

        {/* Backdrop */}
        <div
          className={clsx(
            "absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto",
            mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none",
          )}
          onClick={() => setMobileOpen(false)}
        />
      </div>

      {/* Main content area — offset by sidebar width */}
      <div
        className={clsx(
          "flex flex-col min-h-screen bg-[#F4F7FA] transition-all duration-300 overflow-x-hidden",
          collapsed ? "md:ml-20" : "md:ml-[260px]"
        )}
      >
        <div className="no-print">
          <Header onToggleSidebar={handleToggle} />
        </div>
        <main className="flex-1 p-8 overflow-y-auto no-scrollbar">
          {children}
        </main>
      </div>
      <TaskTray />
    </div>
    </BackgroundTasksProvider>
  );
}

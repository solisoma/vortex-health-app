"use client";

import { useState, useEffect } from "react";

import clsx from "clsx";
import { Sidebar } from "../components/research-sidebar";
import { Header } from "../components/research-header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [activePath, setActivePath] = useState<string | undefined>("/research");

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

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar
          collapsed={collapsed}
          onTabSwitch={(path) => setActivePath(path)}
          activePath={activePath}
        />
      </div>

      {/* Mobile Sidebar (Always Rendered for Animation) */}
      <div className="md:hidden fixed inset-0 z-50 pointer-events-none">
        {/* Sidebar Container with Slide Animation */}
        <div
          className={clsx(
            "fixed top-0 left-0 h-full w-64 bg-white border-4 border-red-500 shadow-lg transition-transform duration-300 ease-in-out pointer-events-auto",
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
            "absolute inset-0 bg-black/30 transition-opacity duration-300 pointer-events-auto",
            mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none",
          )}
          onClick={() => setMobileOpen(false)}
        />
      </div>

      {/* Main content area */}
      <div className="flex flex-col flex-1">
        <Header onToggleSidebar={handleToggle} />
        <main className="flex-1 p-6 bg-page-bg">{children}</main>
      </div>
    </div>
  );
}

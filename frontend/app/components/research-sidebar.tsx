"use client";

import Link from "next/link";
import {
  Home,
  X,
  BookAudioIcon,
  UploadIcon,
  NotebookPen,
  NotepadTextDashed,
} from "lucide-react";
import clsx from "clsx";
import { useState } from "react";

const navItems = [
  { name: "Dashboard", href: "/research", icon: Home },
  { name: "Upload & Analyze", href: "/research/upload", icon: UploadIcon },
  { name: "AI Research Findings", href: "/research/studies", icon: NotebookPen },
  { name: "Citations", href: "/research/citations", icon: NotebookPen },


  { name: "Cohort Builder", href: "/research/cohort", icon: NotepadTextDashed },
];

export const Sidebar = ({
  collapsed,
  mobile = false,
  onClose,
  onTabSwitch,
  activePath,
}: {
  collapsed: boolean;
  mobile?: boolean;
  onClose?: () => void;
  onTabSwitch?: (path?: string) => void;
  activePath?: string;
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const showFull = !collapsed || isHovered;
  //   const [activePath, setActivePath] = useState("/research");

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={clsx(
        "bg-nav-blue border-r shadow-sm transition-all duration-300 ease-in-out flex flex-col h-full",
        showFull ? "w-64" : "w-20",
        mobile && "w-64", // Force full width on mobile
      )}
    >
      {/* Top Logo + Mobile Close */}
      <div className="p-4 flex items-center justify-between">
        <span className="text-xl font-bold">Vortex</span>
        {mobile && (
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-blue-400 md:hidden"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-1 mt-4">
        {navItems.map(({ name, href, icon: Icon }) => (
          <Link
            key={name}
            href={href}
            onClick={() => onTabSwitch && onTabSwitch(href)} // Close sidebar when navigating on mobile
            className={clsx(
              "flex items-center gap-4 px-4 py-2 hover:bg-blue-400 transition-all",
              showFull ? "justify-start" : "justify-center",
              mobile ? "md:hidden" : "md:flex hidden", // Hide icons on mobile unless mobile is true
              activePath === href && "bg-blue-500 text-white",
            )}
          >
            <Icon size={20} />
            {showFull && <span className="text-sm">{name}</span>}
          </Link>
        ))}
      </nav>
    </aside>
  );
};

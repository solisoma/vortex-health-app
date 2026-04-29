"use client";

import { Menu } from "lucide-react";

export const Header = ({
  onToggleSidebar,
}: {
  onToggleSidebar: () => void;
}) => {
  return (
    <header className="h-16 w-full px-6 flex items-center justify-between border-b bg-white shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded hover:bg-gray-100"
        >
          <Menu size={20} color="gray" />
        </button>
        <h1 className="text-lg font-semibold text-primary">
          Research Dashboard
        </h1>
      </div>
      <div className="text-sm text-muted-foreground">Welcome, Enthusiast</div>
    </header>
  );
};

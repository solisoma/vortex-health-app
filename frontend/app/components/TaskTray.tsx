"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, CheckCircle2, XCircle, ChevronDown, ChevronUp, X, Ban } from "lucide-react";
import { useBackgroundTasks, type BackgroundTask } from "../context/background-tasks";

export default function TaskTray() {
  const { tasks, cancelTask, dismissTask } = useBackgroundTasks();
  const [collapsed, setCollapsed] = useState(false);

  if (tasks.length === 0) return null;

  const runningCount = tasks.filter((t) => t.status === "running").length;

  return (
    <div className="fixed bottom-6 right-6 z-[200] w-80 rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between px-4 py-3 border-b border-border hover:bg-page-bg transition-colors"
      >
        <div className="flex items-center gap-2">
          {runningCount > 0 ? (
            <Loader2 size={14} className="text-primary animate-spin" />
          ) : (
            <CheckCircle2 size={14} className="text-status-green" />
          )}
          <span className="text-xs font-bold text-text-strong">
            {runningCount > 0
              ? `${runningCount} task${runningCount > 1 ? "s" : ""} running`
              : "All tasks complete"}
          </span>
        </div>
        {collapsed
          ? <ChevronUp size={14} className="text-text-label" />
          : <ChevronDown size={14} className="text-text-label" />}
      </button>

      {/* Task list */}
      {!collapsed && (
        <div className="flex flex-col divide-y divide-border max-h-72 overflow-y-auto">
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              onCancel={cancelTask}
              onDismiss={dismissTask}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TaskRow({
  task,
  onCancel,
  onDismiss,
}: {
  task: BackgroundTask;
  onCancel: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 bg-surface hover:bg-page-bg transition-colors">
      {/* Status icon */}
      <div className="shrink-0 mt-0.5">
        {task.status === "running" && (
          <Loader2 size={14} className="text-primary animate-spin" />
        )}
        {task.status === "done" && (
          <CheckCircle2 size={14} className="text-status-green" />
        )}
        {task.status === "error" && (
          <XCircle size={14} className="text-severe" />
        )}
        {task.status === "cancelled" && (
          <Ban size={14} className="text-text-label" />
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
            {task.type === "analysis" ? "Analysis" : "Upload"}
          </span>
        </div>
        <p className="text-xs font-semibold text-text-body truncate">{task.label}</p>
        <p
          className={`text-[11px] mt-0.5 truncate ${
            task.status === "error"
              ? "text-severe"
              : task.status === "cancelled"
                ? "text-text-muted italic"
                : "text-text-label"
          }`}
        >
          {task.status === "error"
            ? (task.error ?? task.statusText)
            : task.statusText}
        </p>
        {task.status === "done" && task.type === "analysis" && (
          <Link
            href="/research/studies"
            className="text-[11px] font-bold text-primary hover:underline mt-1 block"
          >
            View Results →
          </Link>
        )}
      </div>

      {/* Actions */}
      <div className="shrink-0 flex items-center gap-1">
        {task.status === "running" && (
          <button
            onClick={() => onCancel(task.id)}
            title="Cancel"
            className="p-1 rounded-md text-text-label hover:text-severe hover:bg-severe-bg transition-all"
          >
            <X size={13} />
          </button>
        )}
        {task.status !== "running" && (
          <button
            onClick={() => onDismiss(task.id)}
            title="Dismiss"
            className="p-1 text-text-label hover:text-text-body transition-colors"
          >
            <X size={12} />
          </button>
        )}
      </div>
    </div>
  );
}

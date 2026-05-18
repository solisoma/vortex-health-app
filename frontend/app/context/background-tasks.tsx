"use client";

import {
  createContext,
  useContext,
  useCallback,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { API_BASE_URL } from "../lib/api";
import { runQuery } from "../research/upload/api";
import { ingestDocument } from "../research/documents/api";

export type TaskStatus = "running" | "done" | "error" | "cancelled";
export type TaskType = "analysis" | "upload";

export interface BackgroundTask {
  id: string;
  type: TaskType;
  label: string;
  status: TaskStatus;
  statusText: string;
  error?: string;
}

interface BackgroundTasksCtx {
  tasks: BackgroundTask[];
  startAnalysis: (query: string, documentIds: string[]) => string;
  startUpload: (file: File, docId: string, nValue: number) => string;
  cancelTask: (id: string) => void;
  dismissTask: (id: string) => void;
}

const BackgroundTasksContext = createContext<BackgroundTasksCtx | null>(null);

export function BackgroundTasksProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<BackgroundTask[]>([]);
  // Keyed by task id — holds the AbortController for each running task
  const controllers = useRef<Map<string, AbortController>>(new Map());

  const updateTask = useCallback((id: string, patch: Partial<BackgroundTask>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const startAnalysis = useCallback(
    (query: string, documentIds: string[]) => {
      const id = `analysis-${Date.now()}`;
      const label = query.length > 55 ? query.slice(0, 55) + "…" : query;
      const controller = new AbortController();
      controllers.current.set(id, controller);

      setTasks((prev) => [
        ...prev,
        { id, type: "analysis", label, status: "running", statusText: "Starting…" },
      ]);

      (async () => {
        try {
          const stream = runQuery({ query, document_ids: documentIds }, controller.signal, id);
          for await (const event of stream) {
            const raw = event.data as Record<string, unknown>;
            const text =
              typeof event.data === "string"
                ? (event.data as unknown as string)
                : ((raw?.message ?? raw?.content ?? "") as string);

            if (event.type === "result") {
              controllers.current.delete(id);
              updateTask(id, { status: "done", statusText: "Complete" });
              return;
            }
            if (text) updateTask(id, { statusText: text });
          }
          controllers.current.delete(id);
          updateTask(id, { status: "done", statusText: "Complete" });
        } catch (err) {
          controllers.current.delete(id);
          if (err instanceof DOMException && err.name === "AbortError") {
            updateTask(id, { status: "cancelled", statusText: "Cancelled" });
          } else {
            updateTask(id, {
              status: "error",
              statusText: "Failed",
              error: err instanceof Error ? err.message : "Analysis failed",
            });
          }
        }
      })();

      return id;
    },
    [updateTask],
  );

  const startUpload = useCallback(
    (file: File, docId: string, nValue: number) => {
      const id = `upload-${docId}`;
      const controller = new AbortController();
      controllers.current.set(id, controller);

      setTasks((prev) => [
        ...prev,
        { id, type: "upload", label: file.name, status: "running", statusText: "Uploading…" },
      ]);

      (async () => {
        try {
          const stream = ingestDocument(docId, file, nValue, controller.signal, id);
          for await (const event of stream) {
            const raw = event.data as Record<string, unknown>;
            if (event.type === "progress") {
              const text =
                typeof event.data === "string"
                  ? (event.data as unknown as string)
                  : ((raw?.message ?? raw?.status ?? "Processing…") as string);
              updateTask(id, { statusText: text });
            } else if (event.type === "result") {
              controllers.current.delete(id);
              updateTask(id, { status: "done", statusText: "Ready" });
              return;
            }
          }
          controllers.current.delete(id);
          updateTask(id, { status: "done", statusText: "Ready" });
        } catch (err) {
          controllers.current.delete(id);
          if (err instanceof DOMException && err.name === "AbortError") {
            updateTask(id, { status: "cancelled", statusText: "Cancelled" });
          } else {
            updateTask(id, {
              status: "error",
              statusText: "Failed",
              error: err instanceof Error ? err.message : "Upload failed",
            });
          }
        }
      })();

      return id;
    },
    [updateTask],
  );

  const cancelTask = useCallback((id: string) => {
    // Signal the backend to stop at its next checkpoint
    if (id.startsWith("analysis-")) {
      fetch(`${API_BASE_URL}/query/cancel/${id}`, { method: "POST" }).catch(() => {});
    } else if (id.startsWith("upload-")) {
      fetch(`${API_BASE_URL}/ingest/cancel/${id}`, { method: "POST" }).catch(() => {});
    }
    // Drop the SSE connection
    const controller = controllers.current.get(id);
    if (controller) {
      controller.abort();
      controllers.current.delete(id);
    }
  }, []);

  const dismissTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <BackgroundTasksContext.Provider
      value={{ tasks, startAnalysis, startUpload, cancelTask, dismissTask }}
    >
      {children}
    </BackgroundTasksContext.Provider>
  );
}

export function useBackgroundTasks() {
  const ctx = useContext(BackgroundTasksContext);
  if (!ctx) throw new Error("useBackgroundTasks must be used within BackgroundTasksProvider");
  return ctx;
}

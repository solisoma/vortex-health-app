"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { UploadedFile, AnalysisGoal } from "./types";
import { uploadFile } from "./api";

import FileDropZone from "../../components/upload/FileDropZone";
import FileList from "../../components/upload/FileList";
import AnalysisGoalPicker from "../../components/upload/AnalysisGoalPicker";
import CustomQueryInput from "../../components/upload/CustomQueryInput";
import UploadSummary from "../../components/upload/UploadSummary";
import { Loader2 } from "lucide-react";

export default function UploadAnalyzePage() {
  const router = useRouter();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [selectedGoal, setSelectedGoal] = useState<AnalysisGoal | null>(null);
  const [customQuery, setCustomQuery] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState("");

  // File handlers
  const handleFilesAdded = useCallback(async (newFiles: File[]) => {
    // Create placeholder entries with "uploading" status
    const placeholders: UploadedFile[] = newFiles.map((f, i) => ({
      id: `temp-${Date.now()}-${i}`,
      name: f.name,
      type: f.name.endsWith(".pdf")
        ? "PDF" as const
        : f.name.endsWith(".docx")
          ? "DOCX" as const
          : f.name.endsWith(".csv")
            ? "CSV" as const
            : "TXT" as const,
      sizeBytes: f.size,
      recordCount: null,
      status: "uploading" as const,
      uploadedAt: new Date(),
    }));

    setFiles((prev) => [...prev, ...placeholders]);

    // Simulate uploading each file
    for (let i = 0; i < newFiles.length; i++) {
      try {
        const result = await uploadFile(newFiles[i]);
        setFiles((prev) =>
          prev.map((f) =>
            f.id === placeholders[i].id ? { ...result, id: placeholders[i].id } : f,
          ),
        );
      } catch {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === placeholders[i].id
              ? { ...f, status: "error" as const, error: "Upload failed" }
              : f,
          ),
        );
      }
    }
  }, []);

  const handleRemoveFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleClearAll = useCallback(() => {
    setFiles([]);
  }, []);

  //  Analysis handler
  const handleRunAnalysis = useCallback(async () => {
    if (!selectedGoal || files.length === 0) return;

    setIsAnalyzing(true);
    setAnalysisStatus("Initializing Vortex Agent...");

    const docIds = files.filter((f) => f.status === "ready").map((f) => f.id);
    const query = customQuery || selectedGoal.label;

    try {
      const response = await fetch("http://localhost:8000/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query,
          document_ids: docIds
        })
      });

      if (!response.ok) throw new Error("Analysis failed to start");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let sessionId: number | null = null;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const event = JSON.parse(line.substring(6));
                if (event.type === "status") {
                  setAnalysisStatus(event.content);
                } else if (event.type === "data") {
                  sessionId = event.content.id;
                }
              } catch (e) {
                console.error("Error parsing SSE event", e);
              }
            }
          }
        }
      }

      setIsAnalyzing(false);
      if (sessionId) {
        router.push(`/research/studies?session_id=${sessionId}`);
      } else {
        router.push("/research/studies");
      }
    } catch (err) {
      console.error(err);
      setIsAnalyzing(false);
      alert("Analysis failed. Please try again.");
    }
  }, [selectedGoal, files, customQuery, router]);

  const readyCount = files.filter((f) => f.status === "ready").length;
  const canRun = readyCount > 0 && selectedGoal !== null && !isAnalyzing;

  return (
    <div className="max-w-7xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-strong">
          Upload & Analyze
        </h1>
        <p className="text-sm text-text-label mt-1">
          Upload clinical documents and run AI-powered analysis
        </p>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Left Column: Upload Documents */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              1
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Upload Documents
              </h2>
              <p className="text-xs text-text-label">
                Upload clinical notes, reports, and other medical documents for analysis.
              </p>
            </div>
          </div>

          <FileDropZone
            onFilesAdded={handleFilesAdded}
            disabled={isAnalyzing}
          />

          <FileList
            files={files}
            onRemove={handleRemoveFile}
            onClearAll={handleClearAll}
          />
        </div>

        {/* Right Column: Analysis Configuration */}
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              2
            </div>
            <div>
              <h2 className="text-base font-bold text-text-strong">
                Analysis Configuration
              </h2>
              <p className="text-xs text-text-label">
                Choose what you want the AI to extract and analyze.
              </p>
            </div>
          </div>

          <AnalysisGoalPicker
            selected={selectedGoal}
            onSelect={setSelectedGoal}
          />
        </div>
      </div>

      {/* Full-width: Custom Research Query */}
      <div className="bg-surface rounded-2xl border border-border shadow-sm p-6 mt-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
            3
          </div>
          <div>
            <h2 className="text-base font-bold text-text-strong">
              Custom Research Query{" "}
              <span className="text-sm font-normal text-text-label">
                (Optional)
              </span>
            </h2>
          </div>
        </div>

        <CustomQueryInput value={customQuery} onChange={setCustomQuery} />
      </div>

      {/* Upload Summary + CTA */}
      {files.length > 0 && (
        <UploadSummary
          files={files}
          isAnalyzing={isAnalyzing}
          canRun={canRun}
          onRunAnalysis={handleRunAnalysis}
        />
      )}

      {/* Analysis Overlay */}
      {isAnalyzing && (
        <div className="fixed inset-0 bg-[#0F172A]/80 backdrop-blur-md z-[100] flex flex-col items-center justify-center text-white p-6">
          <div className="w-full max-w-md flex flex-col items-center text-center gap-8">
            <div className="relative">
              <div className="w-24 h-24 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 size={32} className="text-blue-400 animate-pulse" />
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Analyzing Clinical Evidence</h2>
              <p className="text-blue-200/60 font-medium animate-pulse uppercase tracking-[0.2em] text-[10px]">
                {analysisStatus}
              </p>
            </div>
            <div className="w-full bg-white/10 h-1 rounded-full overflow-hidden">
               <div className="h-full bg-blue-500 animate-[loading_2s_ease-in-out_infinite]" style={{ width: '40%' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

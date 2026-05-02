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

export default function UploadAnalyzePage() {
  const router = useRouter();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [selectedGoal, setSelectedGoal] = useState<AnalysisGoal | null>(null);
  const [customQuery, setCustomQuery] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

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

    const request = {
      fileIds: files.filter((f) => f.status === "ready").map((f) => f.id),
      config: {
        goal: selectedGoal,
        customQuery,
      },
    };

    console.log("🚀 RunAnalysisRequest:", JSON.stringify(request, null, 2));

    // Simulate analysis time
    await new Promise((r) => setTimeout(r, 3000));

    setIsAnalyzing(false);
    router.push("/research/studies");
  }, [selectedGoal, files, customQuery]);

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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
    </div>
  );
}

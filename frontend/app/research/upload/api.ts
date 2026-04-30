

import type { UploadedFile, FileType, RunAnalysisRequest, RunAnalysisResponse } from "./types";

// Helpers 

let fileCounter = 0;

function inferFileType(name: string): FileType {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf": return "PDF";
    case "docx": return "DOCX";
    case "csv": return "CSV";
    case "txt": return "TXT";
    default: return "TXT";
  }
}

function randomRecordCount(): number {
  return Math.floor(Math.random() * 2000) + 200;
}

// Mock Upload 

export async function uploadFile(file: File): Promise<UploadedFile> {
  // Simulate network latency
  await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));

  fileCounter += 1;

  return {
    id: `file-${fileCounter}-${Date.now()}`,
    name: file.name,
    type: inferFileType(file.name),
    sizeBytes: file.size,
    recordCount: randomRecordCount(),
    status: "ready",
    uploadedAt: new Date(),
  };
}

// Mock Run Analysis 

export async function runAnalysis(
  _req: RunAnalysisRequest,
): Promise<RunAnalysisResponse> {
  // Simulate AI processing time
  await new Promise((r) => setTimeout(r, 3000));

  return {
    narrativeSummary:
      "Analysis complete. Found 47 adverse event reports across 3 documents. " +
      "The most common adverse event was dizziness (23 cases), followed by nausea (14 cases). " +
      "BetaBlock-X appears in 31 of the 47 reports.",
    chart: {
      chartType: "bar",
      title: "Adverse Events by Type",
      xAxisLabel: "Event Type",
      yAxisLabel: "Number of Cases",
      dataPoints: [
        { label: "Dizziness", value: 23 },
        { label: "Nausea", value: 14 },
        { label: "Headache", value: 6 },
        { label: "Fatigue", value: 4 },
      ],
    },
    allCitations: [
      {
        documentId: "clinical_notes_batch_may.pdf",
        pageNumber: 12,
        exactQuote: "Patient reported dizziness 2 hours after BetaBlock-X administration.",
      },
      {
        documentId: "surgery_reports_apr.pdf",
        pageNumber: 34,
        exactQuote: "Post-operative nausea noted in patients receiving BetaBlock-X.",
      },
    ],
  };
}

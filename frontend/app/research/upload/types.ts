// Document Types (from backend)

export interface DocumentSummary {
  document_id: string;
  file_name: string | null;
  created_at: string;
}

// File Upload Types (used by Documents page) 

export type FileStatus = "uploading" | "processing" | "ready" | "error";

export type FileType = "PDF" | "DOCX" | "TXT" | "CSV";

export interface UploadedFile {
  id: string;
  name: string;
  type: FileType;
  sizeBytes: number;
  recordCount: number | null; // null until backend returns count
  status: FileStatus;
  uploadedAt: Date;
  error?: string;
}

// Analysis Configuration Types

export type AnalysisGoal =
  | "adverse_event"
  | "treatment_comparison"
  | "disease_progression"
  | "clinical_trial_cohort"
  | "natural_history"
  | "custom_analysis";

export interface AnalysisGoalOption {
  id: AnalysisGoal;
  title: string;
  description: string;
  icon: string; // emoji or icon name
  iconBg: string; // background color for icon circle
}

export interface AnalysisConfig {
  goal: AnalysisGoal;
  customQuery: string; // empty string if not provided
}

// API Request / Response Types

export interface QueryRequest {
  query: string;
  document_ids: string[];
  task_id?: string;
}

export interface Citation {
  documentId: string;
  pageNumber: number;
  exactQuote: string;
}

export interface DataRow {
  patientId: string;
  extractedAttributes: Record<string, string>;
  citation: Citation;
}

export interface ChartDataPoint {
  label: string;
  value: number;
}

export interface ChartConfig {
  chartType: "bar" | "pie" | "line";
  title: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  dataPoints: ChartDataPoint[];
}

export interface RunAnalysisResponse {
  narrativeSummary?: string;
  dataTable?: DataRow[];
  chart?: ChartConfig;
  allCitations: Citation[];
}

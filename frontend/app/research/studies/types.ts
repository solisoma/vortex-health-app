// Research Studies Page Types

export type SeverityLevel = "Mild" | "Moderate" | "Severe" | "None";

export interface PatientRow {
  patientId: string;
  age: number;
  gender: "Male" | "Female";
  medication: string;
  symptoms: string;
  onsetDate: string;
  severity: SeverityLevel;
  citation: {
    documentId: string;
    pageNumber: number;
    exactQuote: string;
  };
}

export interface SymptomData {
  name: string;
  percentage: number;
  count: number;
  color: string;
}

export interface SeverityData {
  mild: { count: number; percentage: number };
  moderate: { count: number; percentage: number };
  severe: { count: number; percentage: number };
  none: { count: number; percentage: number };
}

export interface TopMedicationData {
  name: string;
  description: string;
  mentions: number;
}

export interface SummaryStats {
  documentsAnalyzed: number;
  patientsExtracted: number;
  findingsExtracted: number;
  extractionConfidence: number; // 0–100
}

export interface FindingsData {
  narrativeSummary: string;
  stats: SummaryStats;
  patients: PatientRow[];
  symptoms: SymptomData[];
  totalFindings: number;
  severity: SeverityData;
  topMedication: TopMedicationData;
  analysisDate: string; // e.g. "May 18, 2025 • 2:45 PM"
}

import type { FindingsData } from "./types";

// Mock data for Research Studies Page (Draft State)

export const MOCK_FINDINGS: FindingsData = {
  narrativeSummary:
    "Our AI analyzed 14 clinical notes for patients taking BetaBlock-X. The most common reported symptoms were dizziness (32%), nausea (21%), and fatigue (18%). Most cases were mild to moderate in severity. No serious adverse events were detected in this dataset.",
  stats: {
    documentsAnalyzed: 14,
    patientsExtracted: 176,
    findingsExtracted: 248,
    extractionConfidence: 98,
  },
  analysisDate: "May 18, 2025 • 2:45 PM",
  symptoms: [
    { name: "Dizziness", percentage: 32, count: 56, color: "#3B82F6" },
    { name: "Nausea", percentage: 21, count: 37, color: "#F59E0B" },
    { name: "Fatigue", percentage: 18, count: 31, color: "#EF4444" },
    { name: "Headache", percentage: 12, count: 21, color: "#8B5CF6" },
    { name: "Rash", percentage: 7, count: 12, color: "#10B981" },
    { name: "Other", percentage: 10, count: 17, color: "#6B7280" },
  ],
  totalFindings: 174,
  severity: {
    mild: { count: 98, percentage: 55.7 },
    moderate: { count: 53, percentage: 30.1 },
    severe: { count: 3, percentage: 1.7 },
    none: { count: 22, percentage: 12.5 },
  },
  topMedication: {
    name: "BetaBlock-X",
    description: "Most frequently mentioned medication in the analyzed documents.",
    mentions: 176,
  },
  patients: [
    { patientId: "A102", age: 45, gender: "Female", medication: "BetaBlock-X", symptoms: "Dizziness, Nausea", onsetDate: "May 12, 2025", severity: "Mild", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 12, exactQuote: "Patient A102 reported intermittent dizziness and mild nausea 2 hours after BetaBlock-X administration." } },
    { patientId: "B441", age: 62, gender: "Male", medication: "BetaBlock-X", symptoms: "None reported", onsetDate: "May 10, 2025", severity: "None", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 18, exactQuote: "Patient B441 showed no adverse symptoms during the observation period." } },
    { patientId: "C315", age: 38, gender: "Female", medication: "BetaBlock-X", symptoms: "Nausea", onsetDate: "May 11, 2025", severity: "Mild", citation: { documentId: "surgery_reports_apr.pdf", pageNumber: 7, exactQuote: "Patient C315 experienced mild nausea post-medication." } },
    { patientId: "D772", age: 51, gender: "Male", medication: "BetaBlock-X", symptoms: "Nausea, Headache", onsetDate: "May 09, 2025", severity: "Moderate", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 24, exactQuote: "D772 presented with moderate nausea and persistent headache following BetaBlock-X intake." } },
    { patientId: "E901", age: 29, gender: "Female", medication: "BetaBlock-X", symptoms: "Dizziness", onsetDate: "May 12, 2025", severity: "Mild", citation: { documentId: "discharge_summaries_may.pdf", pageNumber: 3, exactQuote: "E901 discharged with mild dizziness, advised follow-up." } },
    { patientId: "F284", age: 47, gender: "Male", medication: "BetaBlock-X", symptoms: "Fatigue", onsetDate: "May 08, 2025", severity: "Mild", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 31, exactQuote: "F284 reported fatigue beginning on day 2 of BetaBlock-X treatment." } },
    { patientId: "G110", age: 54, gender: "Female", medication: "BetaBlock-X", symptoms: "Dizziness, Fatigue", onsetDate: "May 10, 2025", severity: "Moderate", citation: { documentId: "surgery_reports_apr.pdf", pageNumber: 15, exactQuote: "G110 experienced moderate dizziness and fatigue during recovery." } },
    { patientId: "H662", age: 41, gender: "Male", medication: "BetaBlock-X", symptoms: "None reported", onsetDate: "May 07, 2025", severity: "None", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 40, exactQuote: "No adverse effects noted for patient H662." } },
    { patientId: "I233", age: 36, gender: "Female", medication: "BetaBlock-X", symptoms: "Nausea", onsetDate: "May 12, 2025", severity: "Mild", citation: { documentId: "discharge_summaries_may.pdf", pageNumber: 9, exactQuote: "I233 reported transient nausea, resolved without intervention." } },
    { patientId: "J890", age: 60, gender: "Male", medication: "BetaBlock-X", symptoms: "Dizziness", onsetDate: "May 11, 2025", severity: "Mild", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 45, exactQuote: "J890 experienced mild dizziness on day 1 of BetaBlock-X." } },
    { patientId: "K455", age: 33, gender: "Female", medication: "BetaBlock-X", symptoms: "Headache", onsetDate: "May 13, 2025", severity: "Mild", citation: { documentId: "surgery_reports_apr.pdf", pageNumber: 22, exactQuote: "K455 reported tension headache attributed to medication." } },
    { patientId: "L761", age: 58, gender: "Male", medication: "BetaBlock-X", symptoms: "Fatigue, Rash", onsetDate: "May 09, 2025", severity: "Moderate", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 52, exactQuote: "L761 developed a mild rash and significant fatigue after 3 days." } },
    { patientId: "M392", age: 44, gender: "Female", medication: "BetaBlock-X", symptoms: "Dizziness", onsetDate: "May 14, 2025", severity: "Severe", citation: { documentId: "discharge_summaries_may.pdf", pageNumber: 14, exactQuote: "M392 experienced severe dizziness requiring ER evaluation." } },
    { patientId: "N108", age: 70, gender: "Male", medication: "BetaBlock-X", symptoms: "Nausea, Fatigue", onsetDate: "May 06, 2025", severity: "Moderate", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 58, exactQuote: "N108, elderly patient, showed moderate nausea and fatigue." } },
    { patientId: "O547", age: 27, gender: "Female", medication: "BetaBlock-X", symptoms: "None reported", onsetDate: "May 15, 2025", severity: "None", citation: { documentId: "surgery_reports_apr.pdf", pageNumber: 28, exactQuote: "O547 tolerated BetaBlock-X well with no side effects." } },
    { patientId: "P634", age: 53, gender: "Male", medication: "BetaBlock-X", symptoms: "Headache, Dizziness", onsetDate: "May 10, 2025", severity: "Moderate", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 63, exactQuote: "P634 complained of persistent headache and episodic dizziness." } },
    { patientId: "Q219", age: 39, gender: "Female", medication: "BetaBlock-X", symptoms: "Rash", onsetDate: "May 11, 2025", severity: "Mild", citation: { documentId: "discharge_summaries_may.pdf", pageNumber: 19, exactQuote: "Q219 presented with a localized rash on forearm." } },
    { patientId: "R880", age: 65, gender: "Male", medication: "BetaBlock-X", symptoms: "Fatigue", onsetDate: "May 08, 2025", severity: "Severe", citation: { documentId: "clinical_notes_batch_may.pdf", pageNumber: 71, exactQuote: "R880 experienced debilitating fatigue, medication paused." } },
  ],
};

import { API_BASE_URL, parseSSEStream, type SSEEvent } from "../lib/api";


export interface PossibleCondition {
  name: string;
  likelihood: "LIKELY" | "POSSIBLE" | "UNLIKELY";
  probability: number;
  context_note: string;
  reasoning: string;
}

export interface Recommendation {
  title: string;
  description: string;
}

export interface DiagnosisResponse {
  possible_conditions: PossibleCondition[];
  severity: "EMERGENCY" | "URGENT" | "MODERATE" | "MILD" | "NONE";
  severity_action: string;
  severity_note: string;
  recommendations: Recommendation[];
}


export interface DiagnoseRequest {
  patient_name: string;
  symptoms: string;
  image_base64?: string;
  document_ids?: string[];
}


export async function* diagnosePatient(
  request: DiagnoseRequest,
): AsyncGenerator<SSEEvent> {
  const res = await fetch(`${API_BASE_URL}/diagnose`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    throw new Error(`Diagnosis failed: ${res.statusText}`);
  }

  yield* parseSSEStream(res);
}

// History API calls

export interface DiagnosisSessionSummary {
  id: number;
  patient_name: string;
  created_at: string;
  result_data: DiagnosisResponse | null;
}

export interface DiagnosisSessionDetail {
  id: number;
  patient_name: string;
  symptoms_text: string;
  image_base64: string | null;
  document_ids: string[] | null;
  result_data: DiagnosisResponse | null;
  created_at: string;
}

export async function fetchPatientNames(): Promise<string[]> {
  const res = await fetch(`${API_BASE_URL}/history/diagnosis/patients`);
  if (!res.ok) throw new Error(`Failed: ${res.statusText}`);
  return res.json();
}

export async function fetchPatientRecords(
  patientName: string,
): Promise<DiagnosisSessionSummary[]> {
  const res = await fetch(
    `${API_BASE_URL}/history/diagnosis/patients/${encodeURIComponent(patientName)}`,
  );
  if (!res.ok) throw new Error(`Failed: ${res.statusText}`);
  return res.json();
}

export async function fetchDiagnosisSession(
  sessionId: number,
): Promise<DiagnosisSessionDetail> {
  const res = await fetch(`${API_BASE_URL}/diagnosis/${sessionId}`);
  if (!res.ok) throw new Error(`Failed: ${res.statusText}`);
  return res.json();
}

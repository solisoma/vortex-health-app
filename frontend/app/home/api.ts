import { API_BASE_URL, parseSSEStream, type SSEEvent } from "../lib/api";

// Types matching backend DiagnosisResponse 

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

// Diagnose API call 

export interface DiagnoseRequest {
  patient_name: string;
  symptoms: string;
  image_base64?: string;
  document_ids?: string[];
}

/**
 * Calls POST /diagnose and returns an async generator of SSE events.
 * Event types: 'thought', 'action', 'result'
 */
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

// Research Studies API Client — real backend integration

import { API_BASE_URL } from "../../lib/api";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ResearchHistoryItem {
  id: number;
  query_text: string;
  document_ids: string[];
  created_at: string;
}

export interface PageCitation {
  document_id: string;
  page_number: number | string;
  exact_quote: string;
}

export interface ChartDataPoint {
  label: string;
  value: number;
}

export interface ChartConfiguration {
  chart_type: "bar" | "line" | "pie";
  title: string;
  data_points: ChartDataPoint[];
}

export interface DynamicDataRow {
  patient_id: string;
  extracted_attributes: Record<string, string>;
}

export interface ResearchResultData {
  narrative_summary: string;
  data_table?: DynamicDataRow[];
  chart?: ChartConfiguration;
  all_citations: PageCitation[];
}

export interface ResearchSession {
  id: number;
  query_text: string;
  document_ids: string[];
  result_data: ResearchResultData;
  created_at: string;
}

export interface FindingsPage {
  total: number;
  page: number;
  size: number;
  items: { id: number; label: string; data: Record<string, string> }[];
}

// ── API Functions ─────────────────────────────────────────────────────────────

export async function fetchResearchHistory(): Promise<ResearchHistoryItem[]> {
  const res = await fetch(`${API_BASE_URL}/history/research`);
  if (!res.ok) throw new Error(`Failed to fetch research history: ${res.statusText}`);
  return res.json();
}

export async function fetchResearchSession(sessionId: number): Promise<ResearchSession> {
  const res = await fetch(`${API_BASE_URL}/research/${sessionId}`);
  if (!res.ok) throw new Error(`Failed to fetch session: ${res.statusText}`);
  return res.json();
}

export async function fetchFindings(
  sessionId: number,
  page: number = 1,
  size: number = 20,
): Promise<FindingsPage> {
  const res = await fetch(
    `${API_BASE_URL}/research/${sessionId}/findings?page=${page}&size=${size}`,
  );
  if (!res.ok) throw new Error(`Failed to fetch findings: ${res.statusText}`);
  return res.json();
}

export async function fetchSchema(sessionId: number): Promise<string[]> {
  const res = await fetch(`${API_BASE_URL}/research/${sessionId}/schema`);
  if (!res.ok) throw new Error(`Failed to fetch schema: ${res.statusText}`);
  return res.json();
}

export async function deleteResearchSession(sessionId: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/research/${sessionId}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error(`Failed to delete session: ${res.statusText}`);
}

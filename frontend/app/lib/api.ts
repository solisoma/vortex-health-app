
// Base URL for browser-side API calls. Set in .env.local as NEXT_PUBLIC_API_URL.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";


export interface SSEEvent {
  type: string;
  data: Record<string, unknown>;
}


export async function* parseSSEStream(
  response: Response,
): AsyncGenerator<SSEEvent> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";

    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;

      for (const line of trimmed.split("\n")) {
        if (line.startsWith("data: ")) {
          try {
            const parsed = JSON.parse(line.slice(6));
            yield {
              type: parsed.type ?? "unknown",
              data: parsed.content ?? parsed.data ?? parsed,
            };
          } catch {
            // Skip malformed JSON
            console.warn("[SSE] Malformed event:", line);
          }
        }
      }
    }
  }
}

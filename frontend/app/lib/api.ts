// ── Shared API Configuration & Utilities ──────────────────────────────────────

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// ── SSE Stream Parser ─────────────────────────────────────────────────────────

export interface SSEEvent {
  type: string;
  data: Record<string, unknown>;
}

/**
 * Reads an SSE (Server-Sent Events) stream from a fetch Response.
 * Yields parsed events as { type, data } objects.
 *
 * Expected SSE format from backend:
 *   data: {"type": "progress", "content": "..."}
 */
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

    // SSE events are separated by double newlines
    const parts = buffer.split("\n\n");
    // Keep the last (possibly incomplete) chunk in the buffer
    buffer = parts.pop() ?? "";

    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;

      // Each SSE line starts with "data: "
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

export interface AssistantTrace {
  route: string;
  promptVersion: string;
  provider: string | null;
  model: string | null;
  question: string;
  contextIds: string[];
  promptChars: number;
  completionChars: number;
  promptTokens?: number;
  completionTokens?: number;
  latencyMs: number;
  status: "ok" | "error" | "not_configured" | "bad_request" | "rate_limited";
  error?: string;
}

// Full traces of prompts and tool/model calls go to structured stdout logs,
// one JSON object per line, so they can be shipped to any log drain.
export function logTrace(trace: AssistantTrace): void {
  console.log(
    JSON.stringify({ ts: new Date().toISOString(), event: "ai_trace", ...trace })
  );
}

export interface ProviderConfig {
  name: "openai" | "openrouter";
  baseUrl: string;
  apiKey: string;
  model: string;
}

export const MAX_OUTPUT_TOKENS = 600;
export const REQUEST_TIMEOUT_MS = 30_000;

// Model and provider per task: OpenAI first, OpenRouter as fallback — both
// speak the same Chat Completions wire format, so one client serves both.
export function resolveProvider(): ProviderConfig | null {
  const override = process.env.AI_MODEL?.trim();
  if (process.env.OPENAI_API_KEY) {
    return {
      name: "openai",
      baseUrl: process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
      apiKey: process.env.OPENAI_API_KEY,
      model: override || "gpt-4o-mini",
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      name: "openrouter",
      baseUrl: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
      model: override || "openai/gpt-4o-mini",
    };
  }
  return null;
}

export interface ChatMessage {
  role: "system" | "user";
  content: string;
}

export interface StreamResult {
  text: string;
  promptTokens?: number;
  completionTokens?: number;
}

interface ChatError extends Error {
  status?: number;
}

export async function streamChat(
  provider: ProviderConfig,
  messages: ChatMessage[],
  onDelta: (text: string) => void
): Promise<StreamResult> {
  const res = await withRetry(provider, messages);

  const contentType = res.headers.get("content-type") ?? "";
  if (!res.ok || !contentType.includes("text/event-stream")) {
    const body = await res.text().catch(() => "");
    const err = new Error(
      `Provider ${provider.name} responded ${res.status}: ${body.slice(0, 300)}`
    ) as ChatError;
    err.status = res.status;
    throw err;
  }

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let promptTokens: number | undefined;
  let completionTokens: number | undefined;

  // Parse OpenAI-style SSE: lines of "data: {...}", final "data: [DONE]".
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload);
        const delta: string | undefined = json.choices?.[0]?.delta?.content;
        if (delta) {
          text += delta;
          onDelta(delta);
        }
        // stream_options.include_usage puts usage on the final chunk.
        if (json.usage) {
          promptTokens = json.usage.prompt_tokens;
          completionTokens = json.usage.completion_tokens;
        }
      } catch {
        // Skip keep-alive comments and partial frames.
      }
    }
  }

  return { text, promptTokens, completionTokens };
}

async function withRetry(
  provider: ProviderConfig,
  messages: ChatMessage[]
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${provider.apiKey}`,
        },
        body: JSON.stringify({
          model: provider.model,
          messages,
          stream: true,
          max_tokens: MAX_OUTPUT_TOKENS,
          stream_options: { include_usage: true },
        }),
        signal: controller.signal,
      });
      // Retry once on rate limit or upstream availability; surface others.
      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`Provider returned ${res.status}`);
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1000));
          continue;
        }
      }
      return res;
    } catch (e) {
      lastError = e;
      if (attempt === 0) continue;
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

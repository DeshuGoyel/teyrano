import { NextRequest } from "next/server";
import {
  buildGrounding,
  buildSystemPrompt,
  PROMPT_VERSION,
} from "@/lib/ai/prompts";
import {
  resolveProvider,
  streamChat,
  type ChatMessage,
} from "@/lib/ai/provider";
import { logTrace } from "@/lib/ai/trace";
import { PROPERTIES } from "@/lib/data";

export const runtime = "nodejs";

const MAX_QUESTION_CHARS = 500;
const RATE_LIMIT = 10; // requests
const RATE_WINDOW_MS = 60_000;

const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

function json(req: NextRequest, status: number, body: object) {
  const provider = resolveProvider();
  if (status >= 400) {
    logTrace({
      route: "POST /api/v1/assistant",
      promptVersion: PROMPT_VERSION,
      provider: provider?.name ?? null,
      model: provider?.model ?? null,
      question: "",
      contextIds: [],
      promptChars: 0,
      completionChars: 0,
      latencyMs: 0,
      status: status === 429 ? "rate_limited" : "bad_request",
      error: body instanceof Object && "error" in body ? String(body.error) : undefined,
    });
  }
  return Response.json(body, { status });
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  if (rateLimited(ip)) {
    return Response.json(
      { error: "Rate limit exceeded. Try again in a minute." },
      { status: 429 }
    );
  }

  let body: { question?: unknown; ids?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(req, 400, { error: "Invalid JSON body" });
  }

  const question = body.question;
  if (
    typeof question !== "string" ||
    question.trim().length < 5 ||
    question.length > MAX_QUESTION_CHARS
  ) {
    return json(req, 400, {
      error: `Send question: string (5-${MAX_QUESTION_CHARS} chars)`,
    });
  }

  const rawIds = Array.isArray(body.ids) ? body.ids : [];
  if (rawIds.length > 3 || rawIds.some((id) => typeof id !== "string")) {
    return json(req, 400, { error: "Send ids: string[] with at most 3 ids" });
  }
  const validIds = (rawIds as string[]).filter((id) =>
    PROPERTIES.some((p) => p.id === id)
  );
  if (validIds.length !== rawIds.length) {
    return json(req, 400, { error: "One or more ids are unknown listings" });
  }

  const provider = resolveProvider();
  if (!provider) {
    logTrace({
      route: "POST /api/v1/assistant",
      promptVersion: PROMPT_VERSION,
      provider: null,
      model: null,
      question: question.trim(),
      contextIds: validIds,
      promptChars: 0,
      completionChars: 0,
      latencyMs: Date.now() - startedAt,
      status: "not_configured",
      error: "No provider key in env (OPENAI_API_KEY or OPENROUTER_API_KEY)",
    });
    return Response.json(
      {
        error:
          "AI provider is not configured. Set OPENAI_API_KEY (or OPENROUTER_API_KEY) in the environment and retry.",
      },
      { status: 503 }
    );
  }

  const grounding = buildGrounding(validIds);
  const systemPrompt = buildSystemPrompt(grounding);
  const messages: ChatMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: question.trim() },
  ];

  let completionChars = 0;
  let usage: { promptTokens?: number; completionTokens?: number } = {};
  let streamError: string | undefined;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        const result = await streamChat(provider, messages, (delta) => {
          completionChars += delta.length;
          controller.enqueue(encoder.encode(delta));
        });
        usage = {
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
        };
      } catch (e) {
        streamError = e instanceof Error ? e.message : String(e);
        controller.enqueue(
          encoder.encode("\n[The advisor hit a provider error. Please retry.]")
        );
      } finally {
        controller.close();
        logTrace({
          route: "POST /api/v1/assistant",
          promptVersion: PROMPT_VERSION,
          provider: provider.name,
          model: provider.model,
          question: question.trim(),
          contextIds: grounding.ids,
          promptChars: systemPrompt.length,
          completionChars,
          ...usage,
          latencyMs: Date.now() - startedAt,
          status: streamError ? "error" : "ok",
          error: streamError,
        });
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-teyrano-model": provider.model,
      "x-teyrano-prompt-version": PROMPT_VERSION,
    },
  });
}

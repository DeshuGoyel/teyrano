"use client";

import { useEffect, useRef, useState } from "react";
import { trackFunnel, trackLead } from "@/lib/analytics";

const EXAMPLES = [
  "Which shortlisted home has the lowest all-in cost?",
  "Any audit red flags I should know about?",
];

export default function AdvisorPanel({ ids }: { ids: string[] }) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [model, setModel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    trackFunnel("advisor_question", "viewed");
  }, []);

  async function ask(q: string) {
    if (busy) return;
    trackFunnel("advisor_question", "started");
    setBusy(true);
    setError(null);
    setAnswer("");
    setQuestion(q);
    try {
      const res = await fetch("/api/v1/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q, ids }),
      });
      setModel(res.headers.get("x-teyrano-model"));
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        setError(
          body?.error ?? `The advisor request failed (${res.status}).`
        );
        return;
      }
      trackFunnel("advisor_question", "completed");
      trackLead("advisor_question");
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setAnswer((prev) => prev + decoder.decode(value, { stream: true }));
      }
    } catch {
      setError("Network error — the advisor could not be reached.");
    } finally {
      setBusy(false);
    }
  }

  const scope = ids.length
    ? `Grounded in your ${ids.length} shortlisted home${ids.length > 1 ? "s" : ""}`
    : "Grounded in all 5 listings";

  return (
    <section className="advisor" aria-label="AI advisor">
      <div className="advisor-head">
        <h2>Ask Teyrano</h2>
        <span className="advisor-scope">{scope}</span>
      </div>

      <form
        className="advisor-form"
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. Which home has the weakest ProofBar audit?"
          maxLength={500}
          aria-label="Ask about the shortlisted homes"
        />
        <button className="btn primary" disabled={busy || question.trim().length < 5}>
          {busy ? "Thinking…" : "Ask"}
        </button>
      </form>

      <div className="advisor-examples">
        {EXAMPLES.map((ex) => (
          <button key={ex} className="chip" onClick={() => ask(ex)} disabled={busy}>
            {ex}
          </button>
        ))}
      </div>

      {error && (
        <p className="advisor-error" role="alert">
          {error}
        </p>
      )}

      {(answer || busy) && (
        <div className="advisor-answer" ref={answerRef}>
          {answer || "…"}
        </div>
      )}

      {answer && model && <div className="advisor-meta">{model}</div>}
    </section>
  );
}

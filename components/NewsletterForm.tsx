"use client";

import { useEffect, useState } from "react";
import { trackFunnel, trackLead } from "@/lib/analytics";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  useEffect(() => {
    trackFunnel("newsletter_signup", "viewed");
  }, []);

  function onStart() {
    trackFunnel("newsletter_signup", "started");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const ok = res.ok;
      setState(ok ? "done" : "error");
      if (ok) {
        trackFunnel("newsletter_signup", "completed");
        trackLead("newsletter_signup");
      }
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="newsletter">
        <p className="newsletter-ok">
          Done — check your inbox for the all-in cost sheet.
        </p>
      </div>
    );
  }

  return (
    <form className="newsletter" onSubmit={submit}>
      <p className="newsletter-title">
        Get the full all-in cost sheet — free, one email
      </p>
      <div className="newsletter-row">
        <input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            onStart();
            setEmail(e.target.value);
          }}
          aria-label="Email address"
          aria-invalid={state === "error"}
          aria-describedby={state === "error" ? "newsletter-error" : undefined}
        />
        <button type="submit" disabled={state === "loading"}>
          {state === "loading" ? "…" : "Send it"}
        </button>
      </div>
      {state === "error" && (
        <p className="newsletter-err" id="newsletter-error" role="alert">
          Something went wrong — try again.
        </p>
      )}
    </form>
  );
}

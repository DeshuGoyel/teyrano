"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

export function initAnalytics() {
  if (!key || typeof window === "undefined") return;
  posthog.init(key, {
    api_host: host,
    capture_pageview: true,
    persistence: "localStorage+cookie",
  });
}

/**
 * Funnel taxonomy: every activation path is one funnel with three steps,
 * captured as funnel_viewed / funnel_started / funnel_completed with the
 * funnel name as a property, at most once per step per session — so funnel
 * counts are unique exposures, not raw clicks. The money event is
 * lead_captured, fired when a path produces an identifiable lead.
 */
export type FunnelStep = "viewed" | "started" | "completed";

export type FunnelName =
  | "emi_calculator"
  | "stamp_duty_calculator"
  | "newsletter_signup"
  | "shortlist_compare"
  | "advisor_question";

function stepFlag(funnel: FunnelName, step: FunnelStep) {
  return `teyrano.funnel.${funnel}.${step}`;
}

function sessionId(): string | null {
  try {
    return posthog.get_session_id?.() ?? null;
  } catch {
    return null;
  }
}

export function trackFunnel(
  funnel: FunnelName,
  step: FunnelStep,
  props?: Record<string, unknown>,
) {
  if (!key || typeof window === "undefined") return;
  const flag = stepFlag(funnel, step);
  try {
    if (window.sessionStorage.getItem(flag)) return;
    window.sessionStorage.setItem(flag, "1");
  } catch {
    // storage unavailable (private mode) — fire anyway, dedupe is best-effort
  }
  posthog.capture(`funnel_${step}`, { funnel, session_id: sessionId(), ...props });
}

export function trackLead(
  source: FunnelName,
  props?: Record<string, unknown>,
) {
  if (!key || typeof window === "undefined") return;
  posthog.capture("lead_captured", { source, session_id: sessionId(), ...props });
}

type EventName =
  | "compare_started"
  | "compare_ready"
  | "comparison_opened"
  | "guide_cta_clicked";

export function track(name: EventName, props?: Record<string, unknown>) {
  if (!key || typeof window === "undefined") return;
  posthog.capture(name, props);
}

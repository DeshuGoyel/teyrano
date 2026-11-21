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

type EventName =
  | "compare_started"
  | "compare_ready"
  | "comparison_opened"
  | "guide_cta_clicked"
  | "advisor_question_sent";

export function track(name: EventName, props?: Record<string, unknown>) {
  if (!key || typeof window === "undefined") return;
  posthog.capture(name, props);
}

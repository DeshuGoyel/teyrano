import { describe, it, expect, beforeEach, vi } from "vitest";

const store = new Map<string, string>();

// node environment: lib/analytics only needs window.sessionStorage to exist
Object.defineProperty(globalThis, "window", {
  value: {
    sessionStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
  },
  writable: true,
});

const captured: { event: string; props: Record<string, unknown> }[] = [];

vi.mock("posthog-js", () => ({
  default: {
    init: vi.fn(),
    capture: (event: string, props?: Record<string, unknown>) =>
      captured.push({ event, props: props ?? {} }),
    get_session_id: () => "sess-123",
  },
}));

process.env.NEXT_PUBLIC_POSTHOG_KEY = "test-key";

const { trackFunnel, trackLead } = await import("@/lib/analytics");

beforeEach(() => {
  store.clear();
  captured.length = 0;
});

describe("trackFunnel", () => {
  it("fires funnel_viewed with funnel name and session id", () => {
    trackFunnel("emi_calculator", "viewed");
    expect(captured).toEqual([
      {
        event: "funnel_viewed",
        props: { funnel: "emi_calculator", session_id: "sess-123" },
      },
    ]);
  });

  it("fires each step at most once per session", () => {
    trackFunnel("newsletter_signup", "started");
    trackFunnel("newsletter_signup", "started");
    trackFunnel("newsletter_signup", "started");
    expect(captured).toHaveLength(1);
    expect(captured[0].event).toBe("funnel_started");
  });

  it("dedupes steps independently", () => {
    trackFunnel("shortlist_compare", "viewed");
    trackFunnel("shortlist_compare", "started");
    trackFunnel("shortlist_compare", "completed");
    expect(captured.map((c) => c.event)).toEqual([
      "funnel_viewed",
      "funnel_started",
      "funnel_completed",
    ]);
  });

  it("isolates dedupe by funnel", () => {
    trackFunnel("emi_calculator", "started");
    trackFunnel("stamp_duty_calculator", "started");
    expect(captured).toHaveLength(2);
  });

  it("passes extra props through", () => {
    trackFunnel("shortlist_compare", "completed", { count: 3 });
    expect(captured[0].props).toMatchObject({ funnel: "shortlist_compare", count: 3 });
  });
});

describe("trackLead", () => {
  it("fires lead_captured with source, never deduped", () => {
    trackLead("newsletter_signup");
    trackLead("newsletter_signup");
    expect(captured).toEqual([
      { event: "lead_captured", props: { source: "newsletter_signup", session_id: "sess-123" } },
      { event: "lead_captured", props: { source: "newsletter_signup", session_id: "sess-123" } },
    ]);
  });
});

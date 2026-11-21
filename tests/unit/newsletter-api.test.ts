import { describe, it, expect, vi, afterEach } from "vitest";

const POST = () => import("@/app/api/newsletter/route").then((m) => m.POST);

function req(body: unknown) {
  return new Request("http://localhost:3000/api/newsletter", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function post(body: unknown) {
  const POST = await import("@/app/api/newsletter/route").then((m) => m.POST);
  return POST(req(body));
}

describe("POST /api/newsletter", () => {
  it("rejects a malformed JSON body with 400", async () => {
    const res = await post("not-json{");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "invalid body" });
  });

  it("rejects a missing email with 400", async () => {
    const res = await post({});
    expect(res.status).toBe(400);
  });

  it("rejects an invalid email with 400 'invalid email'", async () => {
    const res = await post({ email: "not-an-email" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("invalid email");
  });

  it("accepts a valid email without RESEND_API_KEY (log-only degrade)", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const err = vi.spyOn(console, "error");
    const res = await post({ email: "buyer@example.com" });
    expect([200, 202]).toContain(res.status);
    // degraded mode must not look like a crash
    expect(err.mock.calls.some((a) => String(a[0]).includes("resend error"))).toBe(false);
  });
});

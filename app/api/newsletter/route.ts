import { NextResponse } from "next/server";

// Newsletter capture. Stores to an internal list endpoint if RESEND_API_KEY
// is absent (log-only), sends the welcome email via Resend when configured.
const WELCOME_SUBJECT = "Your Teyrano all-in cost sheet";

const WELCOME_HTML = `
<div style="font-family:system-ui,sans-serif;max-width:560px">
  <h2 style="color:#0a1122">Your all-in cost sheet</h2>
  <p>Here's the one thing to remember: <strong>never compare properties on asking price</strong>. The true cost is price + transfer stack (stamp duty, registration, GST/agency) + outflow till possession.</p>
  <ul>
    <li><a href="https://teyrano.com/calculators/stamp-duty">Stamp duty &amp; all-in cost calculator</a></li>
    <li><a href="https://teyrano.com/calculators/emi">EMI calculator (INR/AED)</a></li>
    <li><a href="https://teyrano.com/compare">Comparison Desk — ProofBar 7-point audit</a></li>
  </ul>
  <p>— Team Teyrano</p>
</div>`;

export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: string };
    email = (body.email ?? "").trim().toLowerCase();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "invalid email" }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Not configured: accept the signup, log for manual follow-up.
    console.info("[newsletter] signup (no RESEND_API_KEY):", email);
    return NextResponse.json({ ok: true, emailSent: false });
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Teyrano <hello@teyrano.com>",
        to: email,
        subject: WELCOME_SUBJECT,
        html: WELCOME_HTML,
      }),
    });
    if (!res.ok) {
      console.error("[newsletter] resend error", res.status);
      return NextResponse.json({ ok: true, emailSent: false });
    }
    return NextResponse.json({ ok: true, emailSent: true });
  } catch {
    return NextResponse.json({ ok: true, emailSent: false });
  }
}

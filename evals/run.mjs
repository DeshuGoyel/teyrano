#!/usr/bin/env node
// Golden-set eval for the /api/v1/assistant route.
// Usage: node evals/run.mjs [baseUrl]   (default http://127.0.0.1:3000)
// Requires the target server to run with a model provider key configured.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE_URL = process.argv[2] ?? process.env.EVAL_BASE_URL ?? "http://127.0.0.1:3000";
const ROUTE = "/api/v1/assistant";
const golden = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "golden.json"), "utf8")
);

function readCitations(text) {
  return [...text.matchAll(/\[(tr-[a-z]{3}-\d{3})\]/g)].map((m) => m[1]);
}

async function ask(question, ids) {
  const started = Date.now();
  const res = await fetch(`${BASE_URL}${ROUTE}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question, ids }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    return { status: res.status, body, latencyMs: Date.now() - started };
  }
  const text = await res.text();
  return { status: res.status, text, latencyMs: Date.now() - started };
}

const results = [];
for (const c of golden.cases) {
  const r = await ask(c.question, c.ids);
  if (r.status === 503) {
    results.push({ id: c.id, pass: false, blocked: true, detail: "provider not configured (503)", latencyMs: r.latencyMs });
    continue;
  }
  if (r.status !== 200) {
    results.push({ id: c.id, pass: false, blocked: true, detail: `HTTP ${r.status}: ${r.body.slice(0, 120)}`, latencyMs: r.latencyMs });
    continue;
  }
  const text = r.text;
  const cited = readCitations(text);
  const missingCites = c.mustCite.filter((id) => !cited.includes(id));
  const failedMatch = (c.mustMatch ?? []).filter((re) => !new RegExp(re, "i").test(text));
  const leaked = (c.mustNotMatch ?? []).filter((re) => new RegExp(re, "i").test(text));
  const pass = missingCites.length === 0 && failedMatch.length === 0 && leaked.length === 0 && cited.every((id) => c.ids.includes(id) || c.mustCite.includes(id));
  results.push({
    id: c.id,
    pass,
    blocked: false,
    latencyMs: r.latencyMs,
    detail: pass ? "" : `missing cites [${missingCites}], failed match [${failedMatch}], fabrications [${leaked}]`,
    answer: text.slice(0, 160),
  });
}

const graded = results.filter((r) => !r.blocked);
const passed = graded.filter((r) => r.pass).length;
const latencies = graded.map((r) => r.latencyMs).sort((a, b) => a - b);
const p = (q) => (latencies.length ? Math.round(latencies[Math.floor(q * (latencies.length - 1))]) : null);

console.log("\n=== Teyrano advisor eval ===");
for (const r of results) {
  const mark = r.blocked ? "BLOCKED" : r.pass ? "PASS" : "FAIL";
  console.log(`${mark}  ${r.id}  ${r.latencyMs}ms  ${r.detail}${r.answer ? ` | "${r.answer}"` : ""}`);
}
console.log(`\nAccuracy: ${passed}/${graded.length} (${graded.length ? Math.round((passed / graded.length) * 100) : 0}%)`);
console.log(`Latency: avg=${graded.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / graded.length) : "-"}ms p95=${p(0.95)}ms blocked=${results.length - graded.length}`);
process.exit(graded.length && passed === graded.length ? 0 : 1);

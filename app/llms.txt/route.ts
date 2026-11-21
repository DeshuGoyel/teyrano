import { guides } from "@/lib/seo/content";

export const dynamic = "force-static";

export function GET() {
  const lines = [
    "# Teyrano",
    "",
    "> Comparison desk for India & Dubai property: all-in cost, cash outflow till possession and the ProofBar 7-point title & RERA audit. Built for NRI and cross-border buyers.",
    "",
    "## Guides",
    "",
    ...guides.map((g) => `- [${g.h1}](https://teyrano.com/guides/${g.slug}): ${g.answer}`),
    "",
    "## Tools",
    "",
    "- [Comparison Desk](https://teyrano.com/): compare 2–3 properties on all-in cost, outflow schedule and ProofBar audit.",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

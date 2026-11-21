import { guides } from "@/lib/seo/content";
import { CITIES, localitySlug, ratesSlug, bhkSlug } from "@/lib/seo/areas";
import { ANGLES, longtailSlug } from "@/lib/seo/longtail";
import { allBudgetSlugs } from "@/lib/seo/budget";

export const dynamic = "force-static";

export function GET() {
  const base = "https://teyrano.com";
  const localityLines: string[] = [];
  for (const city of CITIES.slice(0, 4)) {
    for (const [name] of city.localities.slice(0, 4)) {
      localityLines.push(
        `- [Property in ${name}, ${city.name}](${base}/locality/${localitySlug(city, name)}): indicative band, transfer stack, title checks and yield.`,
        `- [Rates in ${name}](${base}/locality/${ratesSlug(city, name)}): price per sqft with worked examples.`,
        `- [2 BHK price in ${name}](${base}/locality/${bhkSlug(city, name, 2)}): size, price, EMI and rent-vs-buy.`,
      );
      for (const a of ANGLES.slice(0, 4)) {
        localityLines.push(
          `- [${a.title(name, city.name)}](${base}/locality/${longtailSlug(name, city.key, a.key)}): ${a.answer(name, city.name).slice(0, 140)}…`,
        );
      }
    }
  }
  const budgetLines = allBudgetSlugs()
    .slice(0, 30)
    .map((s) => `- [${s.replace(/-/g, " ")}](${base}/locality/${s}): what fits at this budget, all-in cost and EMI.`);

  const lines = [
    "# Teyrano",
    "",
    "> Comparison desk for India & Dubai property: all-in cost, cash outflow till possession and the ProofBar 7-point title & RERA audit. Built for NRI and cross-border buyers.",
    "",
    "## Guides",
    "",
    ...guides.map((g) => `- [${g.h1}](${base}/guides/${g.slug}): ${g.answer}`),
    "",
    "## Locality pages (samples — full set on the site)",
    "",
    ...localityLines,
    "",
    "## Budget pages (samples)",
    "",
    ...budgetLines,
    "",
    "## Tools",
    "",
    `- [Comparison Desk](${base}/): compare 2–3 properties on all-in cost, outflow schedule and ProofBar audit.`,
    `- [Stamp duty calculator](${base}/calculators/stamp-duty): transfer-cost stack by city.`,
    `- [EMI calculator](${base}/calculators/emi): monthly payment, INR or AED.`,
    "",
    "All price figures are indicative bands derived from locality rates; buyers are always directed to verify on official registries (RERA, IGR, DLD).",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

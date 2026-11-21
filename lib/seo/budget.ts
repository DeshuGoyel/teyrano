import { CITIES, getCity, slugify, type CityCosts } from "./areas";
import type { SeoGuide } from "./types";
import { PROPERTIES } from "@/lib/data";

// Live-inventory hook: how many Teyrano-listed properties sit in this city.
export function listingCountForCity(cityKey: string): number {
  const city = getCity(cityKey);
  if (!city) return 0;
  return PROPERTIES.filter((p) => p.city === city.name).length;
}

export function listingsForCity(cityKey: string) {
  const city = getCity(cityKey);
  if (!city) return [];
  return PROPERTIES.filter((p) => p.city === city.name);
}

// Budget pages: "flats below ₹1 crore in [locality]" / "apartments under AED
// 1M in [locality]". Price thresholds are round numbers buyers actually
// search. What fits is DERIVED from the locality band — no invented inventory.

export type BudgetPage = {
  slug: string;
  city: CityCosts;
  locality: string;
  psf: [number, number];
  threshold: number;
};

const INDIA_THRESHOLDS = [5000000, 7500000, 10000000, 15000000, 20000000, 30000000, 50000000];
const DUBAI_THRESHOLDS = [500000, 750000, 1000000, 1500000, 2000000, 5000000];

function inr(n: number): string {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, "")} crore`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")} lakh`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function money(city: CityCosts, n: number): string {
  return city.key === "dubai" ? `AED ${Math.round(n).toLocaleString("en-US")}` : inr(n);
}

function thresholdLabel(city: CityCosts, t: number): string {
  return city.key === "dubai" ? `AED ${(t / 1000000).toFixed(2).replace(/\.00$/, "")}M` : inr(t);
}

function transferPct(city: CityCosts): number {
  return city.stampPct + city.regPct;
}

function fits(city: CityCosts, psf: [number, number], threshold: number): number {
  // largest of the standard sizes that fits at the HIGH end of the band
  const sizes = [350, 500, 650, 800, 1000, 1200, 1500, 1800];
  let best = 0;
  for (const s of sizes) {
    if (psf[1] * s <= threshold) best = s;
  }
  return best;
}

export function budgetSlug(locality: string, cityKey: string, threshold: number): string {
  const t = cityKey === "dubai"
    ? `aed-${Math.round(threshold / 100000) / 10}m`
    : threshold >= 10000000
      ? `${Math.round((threshold / 10000000) * 100) / 100}cr`
      : `${Math.round(threshold / 100000) / 10}lakh`;
  return `flats-below-${t}-in-${slugify(locality)}-${cityKey}`;
}

export function allBudgetSlugs(): string[] {
  const out: string[] = [];
  for (const city of CITIES) {
    const thresholds = city.key === "dubai" ? DUBAI_THRESHOLDS : INDIA_THRESHOLDS;
    for (const [name] of city.localities) {
      for (const t of thresholds) {
        // keep only thresholds where at least ~350 sqft fits at the high end —
        // avoids pages promising nothing ("flats below ₹30 lakh in Worli")
        if (fits(city, [name ? city.localities.find(([n]) => n === name)![1] : 0, city.localities.find(([n]) => n === name)![2]], t) >= 350) {
          out.push(budgetSlug(name, city.key, t));
        }
      }
    }
  }
  return out;
}

export function getBudgetPage(slug: string): BudgetPage | undefined {
  const m = slug.match(/^flats-below-(.+)-in-(.+)-([a-z-]+)$/);
  if (!m) return undefined;
  const city = getCity(m[3]);
  if (!city) return undefined;
  const row = city.localities.find(([name]) => slugify(name) === m[2]);
  if (!row) return undefined;
  const thresholds = city.key === "dubai" ? DUBAI_THRESHOLDS : INDIA_THRESHOLDS;
  for (const t of thresholds) {
    if (budgetSlug(row[0], city.key, t) === slug) {
      return { slug, city, locality: row[0], psf: [row[1], row[2]], threshold: t };
    }
  }
  return undefined;
}

export function buildBudgetGuide(p: BudgetPage): SeoGuide {
  const { city, locality, psf, threshold } = p;
  const isDubai = city.key === "dubai";
  const area = fits(city, psf, threshold);
  const low = psf[0] * area;
  const extra = (transferPct(city) + city.otherPct) / 100 * (psf[1] * area);
  const rent = (city.yieldPct / 100 / 12) * (psf[1] * area);
  const label = thresholdLabel(city, threshold);

  const sizeText = area >= 350
    ? `At the ${money(city, psf[0])}–${money(city, psf[1])}/sqft band, ${label} buys up to about ${area.toLocaleString()} sqft — roughly ${area >= 800 ? "a 2 or 3 BHK" : area >= 550 ? "a 1 or 2 BHK" : "a compact 1 BHK"} — priced ${money(city, low)}–${money(city, psf[1] * area)}.`
    : `At the ${money(city, psf[0])}–${money(city, psf[1])}/sqft band, ${label} buys little here — only compact studios below ~350 sqft, and only at the lower end of the band. For a comfortable ${area >= 0 ? "1 BHK or bigger" : "home"}, a neighbouring locality or a resale unit is the realistic route.`;

  return {
    slug: p.slug,
    keyword: `flats below ${label} in ${locality}`,
    title: `Flats Below ${label} in ${locality} ${city.name} (2026) — What Fits & Real Cost`,
    description: `What ${label} actually buys in ${locality}, ${city.name}: indicative sqft and configuration at the locality band, the ~${transferPct(city) + city.otherPct}% transfer stack above price, EMI context and the checks to run.`,
    h1: `Flats below ${label} in ${locality}, ${city.name} — what fits, what it really costs (2026)`,
    answer: sizeText + ` Above the price, budget ~${transferPct(city) + city.otherPct}% (${money(city, extra)} on the top of the range) for stamp duty, registration and ${isDubai ? "agency and trustee fees" : "GST and society charges"}. Verify every unit against recent registered transactions.`,
    sections: [
      {
        heading: `What ${label} buys in ${locality}`,
        body: sizeText,
      },
      {
        heading: "The real cost above the ticket",
        body: `Transfer stack: ${city.stampNote} (${city.stampPct}%), registration ${city.regPct}%${city.regCap ? ` capped at ${inr(city.regCap)}` : ""}, plus ~${city.otherPct}% for ${city.otherNote} — about ${money(city, extra)} on a unit at the top of this budget. Two similar flats at the same price can differ by lakhs all-in; always compare on the full stack.`,
      },
      {
        heading: "EMI context",
        body: isDubai
          ? `With 20% down on a ${money(city, psf[1] * area)} unit, the loan is ~${money(city, psf[1] * area * 0.8)}; at ~4.5% over 20 years that is roughly ${money(city, (psf[1] * area * 0.8) * (0.045 / 12 * Math.pow(1.00375, 240)) / (Math.pow(1.00375, 240) - 1))} a month.`
          : `With 20% down on a ${money(city, psf[1] * area)} unit, the loan is ~${money(city, psf[1] * area * 0.8)}; at ~8.5% over 20 years that is roughly ${money(city, (psf[1] * area * 0.8) * (0.085 / 12 * Math.pow(1.007083, 240)) / (Math.pow(1.007083, 240) - 1))} a month. Get a sanctioned quote — your rate moves this a lot.`,
      },
      {
        heading: "Rent vs buy at this budget",
        body: `The same home should rent for about ${money(city, rent)} a month at the indicative ${city.yieldPct}% gross yield. Renting starts cheaper in cash-flow terms; buying wins on principal build-up and price growth — model both with your own numbers.`,
      },
      {
        heading: "Checks before you book",
        body: isDubai
          ? `Title deed, RERA project status and escrow on Dubai REST; developer NOC on resale; service-charge history for the tower.`
          : `Encumbrance certificate on the ${city.region} registration portal, RERA registration on the state portal, bank-lien/NOC on the unit, occupancy certificate on ready buildings.`,
      },
    ],
    stats: [
      { label: "Budget", value: `< ${label}` },
      { label: "Indicative size that fits", value: area >= 350 ? `~${area.toLocaleString()} sqft` : "< 350 sqft" },
      { label: "Transfer stack", value: `~${transferPct(city) + city.otherPct}%` },
      { label: "Gross yield", value: `${city.yieldPct}%` },
    ],
    faqs: [
      {
        q: `Can I get a flat below ${label} in ${locality}?`,
        a: sizeText,
      },
      {
        q: `How much extra cash do I need above the price?`,
        a: `~${transferPct(city) + city.otherPct}% — about ${money(city, extra)} on a unit at the top of this budget: ${city.stampPct}% stamp duty, ${city.regPct}% registration, ${isDubai ? "2% agency and trustee fees" : "GST on under-construction, society and legal charges"}.`,
      },
      {
        q: `What EMI should I expect at this budget?`,
        a: `On 20% down for a unit at the top of the range, roughly ${money(city, (psf[1] * area * 0.8) * (0.085 / 12) / (1 - Math.pow(1 + (isDubai ? 0.045 : 0.085) / 240, -240)))} a month at ~${isDubai ? "4.5" : "8.5"}% over 20 years — confirm with a sanctioned quote.`,
      },
      {
        q: `Is ${locality} realistic at this budget, or should I look elsewhere?`,
        a: area >= 500
          ? `Yes — ${label} buys a workable home here at the indicative band. Compare specific projects on all-in cost and check the builder's delivery record before booking.`
          : `At the indicative band, ${locality} is tight at ${label}. Either target a compact/resale unit at the lower end of the band, or look at the neighbouring localities in the same city listed on Teyrano's /areas hub.`,
      },
    ],
    related: [],
  };
}

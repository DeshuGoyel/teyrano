import { CITIES, getCity, slugify, type CityCosts } from "./areas";
import type { SeoGuide } from "./types";

// Long-tail question × locality pages. These target low-competition,
// high-intent queries like "is andheri west safe to live", "best society in
// andheri west", "resale vs new in andheri west" — the searches buyers type
// late in the funnel. Templates stay fact-based; prices derive from the
// locality band; every page ends with verify-on-portal guidance.

export type LongtailPage = {
  slug: string;
  city: CityCosts;
  locality: string;
  psf: [number, number];
  angle: LongtailAngle;
};

export const ANGLES = [
  {
    key: "safe",
    kw: (l: string) => `is ${l} safe to live`,
    title: (l: string, c: string) => `Is ${l} ${c} Safe to Live? (2026) — What to Check`,
    h1: (l: string, c: string) => `Is ${l}, ${c} safe to live in? What to actually check (2026)`,
    answer: (l: string, c: string) =>
      `${l} is an established residential pocket of ${c}, and "safe" is checkable rather than an opinion: look at street lighting and last-mile connectivity after 10pm, police-station jurisdiction, gated vs open societies, and the building's actual security setup (guards, CCTV, single-entry points). Walk the neighbourhood at night once before booking — that tells you more than any article.`,
    stats: null,
  },
  {
    key: "society",
    kw: (l: string) => `best society in ${l}`,
    title: (l: string, c: string) => `Best Societies in ${l} ${c} (2026) — How to Pick`,
    h1: (l: string, c: string) => `Best society in ${l}, ${c} — how to actually pick (2026)`,
    answer: (l: string, c: string) =>
      `"Best" in ${l} is measurable: maintenance per sqft vs amenities actually delivered, society reserves and pending dues, builder's track record in the same compound, occupancy-certificate status, and resale liquidity (how fast units register here). Shortlist 3 societies by these checks, then compare all-in cost side by side — asking price alone misleads.`,
    stats: null,
  },
  {
    key: "resale",
    kw: (l: string) => `resale vs new flat in ${l}`,
    title: (l: string, c: string) => `Resale vs New Flat in ${l} ${c} (2026) — Real Math`,
    h1: (l: string, c: string) => `Resale vs new flat in ${l}, ${c} — the real math (2026)`,
    answer: (l: string, c: string) =>
      `In ${l}, a resale flat is usually cheaper per sqft, immediately rentable, has no GST and its society charges are known — but check the remaining society life, pending dues and the loan-transfer process. A new flat costs more, carries GST (under construction) and delivery risk, but gives modern amenities and a fresh structure. Compare both on all-in cost plus 5-year maintenance, not ticket price.`,
    stats: null,
  },
  {
    key: "rentout",
    kw: (l: string) => `buy flat in ${l} and rent out`,
    title: (l: string, c: string) => `Buying a Flat in ${l} ${c} to Rent Out (2026) — Yield Math`,
    h1: (l: string, c: string) => `Buy a flat in ${l}, ${c} and rent it out — the yield math (2026)`,
    answer: (l: string, c: string) =>
      `At the indicative ${c} locality yield for ${l}, a mid-priced flat should rent for roughly the locality-band rent shown below. Net yield after maintenance, property management and vacancy (typically 1 month/year) will be 1–1.5 points lower than gross. The honest test: recent registered rent for the same tower and configuration, not listed asking rents.`,
    stats: null,
  },
  {
    key: "loan",
    kw: (l: string) => `home loan for flat in ${l}`,
    title: (l: string, c: string) => `Home Loan for a Flat in ${l} ${c} (2026) — What Banks Check`,
    h1: (l: string, c: string) => `Home loan for a flat in ${l}, ${c} — what banks actually check (2026)`,
    answer: (l: string, c: string) =>
      `For a flat in ${l}, banks fund up to 75–80% of the lower of agreement value or their own valuation — and their valuation often sits below the negotiated price, so expect to fund the gap in cash. They check the project's RERA registration, the title search, your income stability and CIBIL/Dhofa score. Pre-approval takes days; sanction on an under-construction project depends on its RERA and escrow status.`,
    stats: null,
  },
  {
    key: "downside",
    kw: (l: string) => `problems living in ${l}`,
    title: (l: string, c: string) => `Downsides of Living in ${l} ${c} (2026) — The Honest List`,
    h1: (l: string, c: string) => `Problems / downsides of living in ${l}, ${c} — the honest list (2026)`,
    answer: (l: string, c: string) =>
      `Every locality trades something for its price. In ${l}, the usual checks are: commute at peak hours (drive it, don't map it), water supply and society tanker dependence, construction dust from surrounding new projects, parking pressure, and noise. Visit twice — once weekday peak, once Sunday evening — and ask residents, not agents.`,
    stats: null,
  },
  {
    key: "invest",
    kw: (l: string) => `is ${l} good for investment`,
    title: (l: string, c: string) => `Is ${l} ${c} Good for Investment? (2026) — The Checklist`,
    h1: (l: string, c: string) => `Is ${l}, ${c} good for property investment? (2026)`,
    answer: (l: string, c: string) =>
      `${l} works as an investment if three numbers hold: entry price at or below recent registered transactions (not asking price), gross yield near the locality band, and resale liquidity (units actually register here every month). Add infrastructure that is delivered, not announced. If your entry is above registered values, no "growth story" fixes the math.`,
    stats: null,
  },
  {
    key: "registration",
    kw: (l: string) => `flat registration process in ${l}`,
    title: (l: string, c: string) => `Flat Registration Process in ${l} ${c} (2026) — Step by Step`,
    h1: (l: string, c: string) => `Flat registration process in ${l}, ${c} — step by step (2026)`,
    answer: (l: string, c: string) =>
      `Registration in ${l} follows the ${c === "Dubai" ? "DLD" : "state registry"} process: verify title and encumbrance, pay stamp duty (${c === "Dubai" ? "4% DLD fee" : "as per the state slab"}), execute the sale deed before the sub-registrar${c === "Dubai" ? " via the trustee office" : ""}, then mutate society and utility records. Budget the full transfer stack — duty, registration, ${c === "Dubai" ? "agency and trustee" : "society and legal"} — before you sign; it is typically 5–8% above price in India and ~6.25% in Dubai.`,
    stats: null,
  },
] as const;

type Angle = (typeof ANGLES)[number];

export function longtailSlug(locality: string, cityKey: string, angleKey: string): string {
  return `${angleKey}-in-${slugify(locality)}-${cityKey}`;
}

export function allLongtailSlugs(): string[] {
  const out: string[] = [];
  for (const city of CITIES) {
    for (const [name] of city.localities) {
      for (const a of ANGLES) out.push(longtailSlug(name, city.key, a.key));
    }
  }
  return out;
}

export function getLongtailPage(slug: string): LongtailPage | undefined {
  const m = slug.match(/^([a-z-]+)-in-(.+)-([a-z-]+)$/);
  if (!m) return undefined;
  const angle = ANGLES.find((a) => a.key === m[1]);
  if (!angle) return undefined;
  const city = getCity(m[3]);
  if (!city) return undefined;
  const row = city.localities.find(([name]) => slugify(name) === m[2]);
  if (!row) return undefined;
  return { slug, city, locality: row[0], psf: [row[1], row[2]], angle: angle as unknown as LongtailAngle };
}

type LongtailAngle = {
  key: string;
  kw: (l: string) => string;
  title: (l: string, c: string) => string;
  h1: (l: string, c: string) => string;
  answer: (l: string, c: string) => string;
};

function inr(n: number): string {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, "")} crore`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")} lakh`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function money(city: CityCosts, n: number): string {
  return city.key === "dubai" ? `AED ${Math.round(n).toLocaleString("en-US")}` : inr(n);
}

function transferPct(city: CityCosts): number {
  return city.stampPct + city.regPct;
}

function rentMonth(city: CityCosts, psf: [number, number]): string {
  const mid = ((psf[0] + psf[1]) / 2) * 1000;
  return money(city, (city.yieldPct / 100 / 12) * mid);
}

function extraBody(p: LongtailPage): { heading: string; body: string }[] {
  const { city, locality, psf } = p;
  const isDubai = city.key === "dubai";
  const mid = ((psf[0] + psf[1]) / 2) * 1000;
  const extra = (transferPct(city) + city.otherPct) / 100 * mid;

  return [
    {
      heading: `${locality} price context (2026)`,
      body: `Indicative rates here are ${money(city, psf[0])}–${money(city, psf[1])}/sqft, so a 1,000 sqft home runs ${money(city, psf[0] * 1000)}–${money(city, psf[1] * 1000)}. Above the price, budget ~${transferPct(city) + city.otherPct}% (${money(city, extra)}) for stamp duty, registration and ${isDubai ? "agency and trustee fees" : "GST and society charges"}.`,
    },
    {
      heading: `Rent in ${locality}`,
      body: `A mid-priced 1,000 sqft home should rent for about ${rentMonth(city, psf)} a month at the indicative ${city.yieldPct}% gross yield — verify against recent registered rents for the same tower, not asking rents.`,
    },
    {
      heading: "Verify before you act",
      body: isDubai
        ? `Title deed, RERA project status and escrow on Dubai REST; developer NOC on resale; service-charge history for the tower.`
        : `Encumbrance certificate on the ${city.region} registration portal, RERA registration on the state portal, bank-lien/NOC on the unit, occupancy certificate on ready buildings.`,
    },
  ];
}

export function buildLongtailGuide(p: LongtailPage): SeoGuide {
  const { city, locality, angle } = p;
  const cityName = city.name;
  const isDubai = city.key === "dubai";
  const faqs = [
    {
      q: angle.kw(locality).replace(/^\w/, (c) => c.toUpperCase()) + "?",
      a: angle.answer(locality, cityName),
    },
    {
      q: `What do flats cost in ${locality}?`,
      a: `Indicatively ${money(city, p.psf[0])}–${money(city, p.psf[1])}/sqft in 2026 — about ${money(city, p.psf[0] * 1000)}–${money(city, p.psf[1] * 1000)} for 1,000 sqft. Verify a specific unit against recent registered transactions.`,
    },
    {
      q: `How much extra cash above the flat price?`,
      a: `~${transferPct(city) + city.otherPct}% — ${city.stampPct}% stamp duty, ${city.regPct}% registration${isDubai ? ", 2% agency and trustee fees" : ", GST on under-construction, society and legal charges"}.`,
    },
    {
      q: `Where do I verify the claims about ${locality}?`,
      a: isDubai
        ? `Dubai REST app and DLD's transaction search — title deeds, project status, escrow and registered rents.`
        : `The ${city.region} registration portal (encumbrance, market value), the state RERA site (project registration), and the society office (dues, OC copy).`,
    },
  ];

  return {
    slug: p.slug,
    keyword: angle.kw(locality),
    title: angle.title(locality, cityName),
    description: `Honest, checkable answer for ${angle.kw(locality)}: the checks that matter in ${locality}, ${cityName}, indicative price and rent context, and the portals to verify everything yourself.`,
    h1: angle.h1(locality, cityName),
    answer: angle.answer(locality, cityName),
    sections: extraBody(p),
    stats: [
      { label: "Indicative rate", value: `${money(city, p.psf[0])}–${money(city, p.psf[1])}/sqft` },
      { label: "Rent (1,000 sqft, est.)", value: `${rentMonth(city, p.psf)}/mo` },
      { label: "Transfer stack", value: `~${transferPct(city)}%` },
      { label: "Gross yield", value: `${city.yieldPct}%` },
    ],
    faqs,
    related: [],
  };
}

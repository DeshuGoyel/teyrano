import { getCity, slugify } from "./areas";
import { PROJECTS, type Project } from "./projects";
import type { CityCosts } from "./areas";
import type { SeoGuide } from "./types";

export function projectSlugOf(p: Project): string {
  return `${slugify(p.builder)}-${slugify(p.name)}-${p.cityKey}`;
}

export type Builder = {
  name: string;
  slug: string;
  projects: Project[];
  cities: CityCosts[];
};

export const BUILDERS: Builder[] = (() => {
  const map = new Map<string, Project[]>();
  for (const p of PROJECTS) {
    const key = slugify(p.builder);
    map.set(key, [...(map.get(key) ?? []), p]);
  }
  return [...map.entries()]
    .map(([slug, projects]) => ({
      name: projects[0].builder,
      slug,
      projects,
      cities: [...new Set(projects.map((p) => getCity(p.cityKey)!))],
    }))
    .sort((a, b) => b.projects.length - a.projects.length);
})();

export function getBuilder(slug: string): Builder | undefined {
  return BUILDERS.find((b) => b.slug === slug);
}

export function allBuilderSlugs(): string[] {
  return BUILDERS.map((b) => b.slug);
}

function buildBuilderGuide(b: Builder): SeoGuide {
  const cityList = [...new Set(b.cities.map((c) => c.name))].join(", ");
  const dubai = b.cities.some((c) => c.key === "dubai");
  const india = b.cities.some((c) => c.key !== "dubai");
  const firstProject = b.projects[0];
  const city = getCity(firstProject.cityKey)!;

  const sections = [
    {
      heading: `${b.name} projects we cover`,
      body: b.projects
        .map(
          (p) =>
            `${p.name} (${p.locality}, ${getCity(p.cityKey)!.name} — ${p.status.toLowerCase()}, ${p.configs})`,
        )
        .join("; ") +
        `. That is ${b.projects.length} project${b.projects.length > 1 ? "s" : ""} across ${cityList}.`,
    },
    {
      heading: "How to price any project honestly",
      body: `Never price a ${b.name} home from the brochure. Take the locality's indicative per-sqft band on Teyrano (every project page shows it), multiply by the actual unit size, then add the transfer stack — stamp duty + registration (${india ? "5–7%" : "4% + agency"}) plus ${india ? "GST and society charges" : "agency and trustee fees"}. Two similar flats from different builders can differ by lakhs in all-in cost even at the same ticket price.`,
    },
    {
      heading: "Builder due-diligence checklist",
      body: `Before booking any ${b.name} project: (1) RERA registration live on the state RERA portal${dubai ? " or Dubai REST" : ""} — the number must appear in the booking form; (2) escrow account confirmed for under-construction work${dubai ? " (DLD escrow)" : ""}; (3) delivery track record — completed projects' actual possession dates vs promised; (4) encumbrance on the land parcel; (5) occupancy certificate on ready projects. This takes an afternoon and catches most of what goes wrong.`,
    },
  ];

  return {
    slug: `builders-${b.slug}`,
    keyword: `${b.name} projects`,
    title: `${b.name} Projects (2026) — Prices, All-In Cost & Due-Diligence Checks`,
    description: `${b.name}'s projects across ${cityList}: indicative price bands, the transfer-cost stack above the ticket, payment-plan notes by status, and the 5-point builder due-diligence checklist to run before booking.`,
    h1: `${b.name} projects — prices, all-in cost & what to verify (2026)`,
    answer: `${b.name} has ${b.projects.length} Teyrano-covered project${b.projects.length > 1 ? "s" : ""} across ${cityList}. Price honestly: locality per-sqft band × unit size + transfer stack (stamp duty, registration, ${india && dubai ? "GST/agency by country" : dubai ? "agency and trustee fees" : "GST and society charges"}). Then run the 5-point due-diligence: RERA registration, escrow, delivery track record, land encumbrance, occupancy certificate.`,
    sections,
    stats: [
      { label: "Projects covered", value: String(b.projects.length) },
      { label: "Cities", value: cityList },
      { label: "Cheapest entry (indicative)", value: cheapest(b) },
      { label: "Focus check", value: "RERA + escrow" },
    ],
    faqs: [
      {
        q: `Is ${b.name} a good builder?`,
        a: `"Good" is checkable, not an opinion: verify each project's RERA registration, confirm the escrow account, compare promised vs actual possession dates on completed projects, and check for litigation or land encumbrance. Do that before the booking amount — it takes one afternoon.`,
      },
      {
        q: `What is the price range of ${b.name} projects?`,
        a: `It varies by city and locality — see each project's page for an indicative band derived from that locality's per-sqft rate. Never compare builders on ticket price alone; compare all-in cost (price + transfer stack + charges).`,
      },
      {
        q: `${b.name} vs other builders — how to decide?`,
        a: `Shortlist by locality first (it drives yield and resale), then compare 2–3 projects in that locality on all-in cost, carpet efficiency (super-built-up vs carpet), maintenance history and delivery record. Teyrano's Comparison Desk does this side by side.`,
      },
      {
        q: `What charges apply above a ${b.name} flat's price?`,
        a: `${india ? "Stamp duty + registration (~5–8% by state), GST on under-construction units, society and legal charges." : ""} ${dubai ? "4% DLD transfer fee, 2% agency fee, trustee office charges and mortgage registration (0.25%) if financed." : ""} Each project page shows the exact stack on a worked example.`,
      },
    ],
    related: [],
  };
}

function cheapest(b: Builder): string {
  let best = Infinity;
  let cur: CityCosts | null = null;
  for (const p of b.projects) {
    const c = getCity(p.cityKey)!;
    const row = c.localities.find(([name]) => name === p.locality);
    const psf: [number, number] = row ? [row[1], row[2]] : c.cityPsf;
    const low = psf[0] * p.sqft[0];
    if (low < best) {
      best = low;
      cur = c;
    }
  }
  if (!cur) return "—";
  return cur.key === "dubai"
    ? `AED ${Math.round(best).toLocaleString("en-US")}`
    : best >= 10000000
      ? `₹${(best / 10000000).toFixed(2).replace(/\.00$/, "")} crore`
      : `₹${Math.round(best / 100000)} lakh`;
}

export function buildBuilderGuideWithCity(b: Builder): { guide: SeoGuide; city: CityCosts } {
  return { guide: buildBuilderGuide(b), city: getCity(b.projects[0].cityKey)! };
}

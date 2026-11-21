import { CITIES, getCity, localitySlug, ratesSlug, slugify, type CityCosts } from "./areas";
import type { SeoGuide } from "./types";

// Curated list of well-known residential projects. Price bands are DERIVED
// from the locality's indicative per-sqft band (never invented absolutes) and
// every page carries a verify-on-portal disclaimer.

export type Project = {
  name: string;
  builder: string;
  cityKey: string;
  locality: string; // must match a locality in CITIES
  status: "Ready to move" | "Under construction" | "New launch";
  configs: string; // e.g. "2, 3 & 4 BHK"
  sqft: [number, number]; // typical unit size range
};

export const PROJECTS: Project[] = [
  // Mumbai / Thane / Navi Mumbai
  { name: "Amara", builder: "Lodha", cityKey: "thane", locality: "Thane West", status: "Under construction", configs: "2 & 3 BHK", sqft: [720, 1150] },
  { name: "Splendora", builder: "Lodha", cityKey: "thane", locality: "Ghodbunder Road", status: "Ready to move", configs: "2, 3 & 4 BHK", sqft: [800, 1400] },
  { name: "Sky City", builder: "Oberoi Realty", cityKey: "mumbai", locality: "Borivali West", status: "Under construction", configs: "3 & 4 BHK", sqft: [800, 1300] },
  { name: "Seasons", builder: "Rustomjee", cityKey: "mumbai", locality: "Kurla West", status: "Ready to move", configs: "2 & 3 BHK", sqft: [700, 1100] },
  { name: "Hiranandani Estate", builder: "Hiranandani", cityKey: "thane", locality: "Ghodbunder Road", status: "Ready to move", configs: "1, 2 & 3 BHK", sqft: [450, 1200] },
  { name: "The Park", builder: "Lodha", cityKey: "mumbai", locality: "Worli", status: "Ready to move", configs: "2, 3 & 4 BHK", sqft: [800, 2000] },
  { name: "Omkar 1973", builder: "Omkar", cityKey: "mumbai", locality: "Worli", status: "Ready to move", configs: "2, 3 & 4 BHK", sqft: [750, 2400] },
  { name: "Piramal Aranya", builder: "Piramal Realty", cityKey: "mumbai", locality: "Byculla", status: "Under construction", configs: "2, 3 & 4 BHK", sqft: [700, 1800] },
  { name: "Godrej Platinum", builder: "Godrej Properties", cityKey: "mumbai", locality: "Vikhroli", status: "Ready to move", configs: "3 & 4 BHK", sqft: [1100, 1900] },
  { name: "Aurum", builder: "Lodha", cityKey: "mumbai", locality: "Vikhroli", status: "Ready to move", configs: "2 & 3 BHK", sqft: [700, 1150] },

  // Bangalore
  { name: "Lakeside Habitat", builder: "Prestige Group", cityKey: "bangalore", locality: "Varthur", status: "Ready to move", configs: "1, 2, 3 & 4 BHK", sqft: [520, 2400] },
  { name: "Shantiniketan", builder: "Prestige Group", cityKey: "bangalore", locality: "Whitefield", status: "Ready to move", configs: "2, 3 & 4 BHK", sqft: [900, 2200] },
  { name: "Dream Acres", builder: "Sobha", cityKey: "bangalore", locality: "Panathur", status: "Ready to move", configs: "1, 2 & 3 BHK", sqft: [530, 1400] },
  { name: "Cornerstone Utopia", builder: "Brigade Group", cityKey: "bangalore", locality: "Varthur", status: "Under construction", configs: "1, 2, 3 & 4 BHK", sqft: [480, 1600] },
  { name: "Marq", builder: "Assetz Property", cityKey: "bangalore", locality: "Whitefield", status: "Ready to move", configs: "2 & 3 BHK", sqft: [650, 1400] },

  // Pune
  { name: "Life Republic", builder: "Kolte-Patil", cityKey: "pune", locality: "Hinjewadi", status: "Under construction", configs: "1, 2 & 3 BHK", sqft: [420, 1100] },
  { name: "Abhilasha", builder: "Rohan Builders", cityKey: "pune", locality: "Wagholi", status: "Ready to move", configs: "2 & 3 BHK", sqft: [650, 1100] },

  // Gurugram
  { name: "Ultima", builder: "DLF", cityKey: "gurugram", locality: "New Gurgaon Sector 92", status: "Ready to move", configs: "2, 3 & 4 BHK", sqft: [1250, 2600] },
  { name: "Golfestate", builder: "M3M India", cityKey: "gurugram", locality: "Sector 65", status: "Ready to move", configs: "3 & 4 BHK", sqft: [1900, 3200] },
  { name: "Primanti", builder: "Tata Housing", cityKey: "gurugram", locality: "Sector 67", status: "Ready to move", configs: "3 & 4 BHK", sqft: [1800, 3600] },
  { name: "Sobha City", builder: "Sobha", cityKey: "gurugram", locality: "Sector 108", status: "Under construction", configs: "2 & 3 BHK", sqft: [1300, 2400] },
  { name: "Palm Gardens", builder: "Emaar India", cityKey: "gurugram", locality: "Dwarka Expressway", status: "Ready to move", configs: "2, 3 & 4 BHK", sqft: [1250, 2500] },

  // Noida
  { name: "Pristine", builder: "ATS Infrastructure", cityKey: "noida", locality: "Sector 150", status: "Ready to move", configs: "2 & 3 BHK", sqft: [1050, 1900] },
  { name: "Woods", builder: "Godrej Properties", cityKey: "noida", locality: "Sector 50", status: "Under construction", configs: "2, 3 & 4 BHK", sqft: [900, 2300] },
  { name: "Moderne", builder: "Mahagun", cityKey: "noida", locality: "Sector 78", status: "Ready to move", configs: "2, 3 & 4 BHK", sqft: [900, 2200] },
  { name: "Parkway", builder: "Ace Group", cityKey: "noida", locality: "Sector 150", status: "Ready to move", configs: "2 & 3 BHK", sqft: [1000, 1800] },
  { name: "Vivante", builder: "Gulshan Homz", cityKey: "noida", locality: "Sector 137", status: "Ready to move", configs: "2 & 3 BHK", sqft: [950, 1750] },

  // Hyderabad
  { name: "Bhooja", builder: "My Home Constructions", cityKey: "hyderabad", locality: "Gachibowli", status: "Ready to move", configs: "3 & 4 BHK", sqft: [1900, 3600] },
  { name: "Sarovar Zenith", builder: "Aparna Constructions", cityKey: "hyderabad", locality: "Nallagandla", status: "Ready to move", configs: "2 & 3 BHK", sqft: [1100, 1900] },
  { name: "Atria", builder: "Rajapushpa Properties", cityKey: "hyderabad", locality: "Kokapet", status: "Ready to move", configs: "3 & 4 BHK", sqft: [1600, 3100] },
  { name: "Apas", builder: "My Home Constructions", cityKey: "hyderabad", locality: "Kokapet", status: "Under construction", configs: "3 & 4 BHK", sqft: [1700, 3400] },

  // Chennai
  { name: "Palm Grove", builder: "Godrej Properties", cityKey: "chennai", locality: "Siruseri", status: "Ready to move", configs: "2 & 3 BHK", sqft: [700, 1400] },
  { name: "Green Acres", builder: "Casagrand", cityKey: "chennai", locality: "Perungudi OMR", status: "Under construction", configs: "2 & 3 BHK", sqft: [650, 1250] },

  // Dubai
  { name: "Dubai Hills Estate", builder: "Emaar", cityKey: "dubai", locality: "Dubai Hills Estate", status: "Under construction", configs: "1–4 BR", sqft: [700, 3200] },
  { name: "Dubai Creek Harbour", builder: "Emaar", cityKey: "dubai", locality: "Dubai Creek Harbour", status: "Under construction", configs: "1–3 BR", sqft: [700, 2100] },
  { name: "Hartland", builder: "Sobha Realty", cityKey: "dubai", locality: "MBR City", status: "Under construction", configs: "1–4 BR", sqft: [700, 3400] },
  { name: "DAMAC Hills", builder: "DAMAC Properties", cityKey: "dubai", locality: "DAMAC Hills", status: "Ready to move", configs: "1–4 BR & villas", sqft: [650, 3600] },
  { name: "Beachfront", builder: "Emaar", cityKey: "dubai", locality: "JBR", status: "Under construction", configs: "1–4 BR", sqft: [750, 3000] },
];

export type ProjectPage = {
  slug: string;
  project: Project;
  city: CityCosts;
};

export function projectSlug(p: Project): string {
  return `${slugify(p.builder)}-${slugify(p.name)}-${p.cityKey}`;
}

export function getProjectPage(slug: string): ProjectPage | undefined {
  const p = PROJECTS.find((x) => projectSlug(x) === slug);
  if (!p) return undefined;
  return { slug, project: p, city: getCity(p.cityKey)! };
}

export function allProjectSlugs(): string[] {
  return PROJECTS.map(projectSlug);
}

function inr(n: number): string {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, "")} crore`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1).replace(/\.0$/, "")} lakh`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function aed(n: number): string {
  return `AED ${Math.round(n).toLocaleString("en-US")}`;
}

function money(city: CityCosts, n: number): string {
  return city.key === "dubai" ? aed(n) : inr(n);
}

function transferPct(city: CityCosts): number {
  return city.stampPct + city.regPct;
}

export function buildProjectGuide(p: ProjectPage): SeoGuide {
  const { project, city } = p;
  const isDubai = city.key === "dubai";
  const localityRow = city.localities.find(([name]) => name === project.locality);
  const psf: [number, number] = localityRow
    ? [localityRow[1], localityRow[2]]
    : city.cityPsf;
  const low = psf[0] * project.sqft[0];
  const high = psf[1] * project.sqft[1];
  const mid = (low + high) / 2;
  const extra = (transferPct(city) + city.otherPct) / 100 * mid;
  const rent = (city.yieldPct / 100 / 12) * mid;
  const reraPortal = isDubai ? "Dubai REST / DLD" : "the state RERA portal";
  const slug = projectSlug(project);

  return {
    slug,
    keyword: `${project.builder} ${project.name} ${city.name} price`,
    title: `${project.builder} ${project.name} ${city.name} (2026) — Price, All-In Cost & Checks`,
    description: `${project.builder} ${project.name}, ${project.locality} ${city.name}: indicative ${money(city, low)}–${money(city, high)} for ${project.configs} (${project.sqft[0].toLocaleString()}–${project.sqft[1].toLocaleString()} sqft), ~${transferPct(city)}% transfer stack, ${project.status.toLowerCase()} status and the title/RERA checks to run.`,
    h1: `${project.builder} ${project.name}, ${project.locality} ${city.name} — price, all-in cost & what to verify (2026)`,
    answer: `${project.builder} ${project.name} (${project.status.toLowerCase()}) in ${project.locality} trades indicatively at ${money(city, psf[0])}–${money(city, psf[1])}/sqft, so ${project.configs} units of ${project.sqft[0].toLocaleString()}–${project.sqft[1].toLocaleString()} sqft span ${money(city, low)}–${money(city, high)}. Budget another ~${transferPct(city) + city.otherPct}% (${money(city, extra)} on a mid-priced unit) for stamp duty, registration and ${isDubai ? "agency/trustee fees" : "GST and society charges"}. Verify RERA status on ${reraPortal} before booking.`,
    sections: [
      {
        heading: "Indicative price band",
        body: `At the locality band of ${money(city, psf[0])}–${money(city, psf[1])}/sqft, ${project.configs} units (${project.sqft[0].toLocaleString()}–${project.sqft[1].toLocaleString()} sqft) work out to ${money(city, low)}–${money(city, high)}. These are derived indicative figures — the honest check is recent registered transactions for the specific tower, not asking price.`,
      },
      {
        heading: "All-in cost above the ticket",
        body: `${city.name} adds ~${transferPct(city)}% transfer (${city.stampNote}; registration ${city.regPct}%${city.regCap ? ` capped at ${inr(city.regCap)}` : ""}) plus ~${city.otherPct}% for ${city.otherNote}. On a mid-priced unit that is about ${money(city, extra)} above the quoted price — compare projects on this all-in figure, because two similar flats can differ by ${isDubai ? "tens of thousands" : "lakhs"} in true cost.`,
      },
      {
        heading: `Status & payment plan (${project.status.toLowerCase()})`,
        body: project.status === "Ready to move"
          ? `Ready to move: you pay the full price plus transfer charges at registration — no construction-linked instalments. Check the occupancy certificate, society formation and any developer NOC before paying the final tranche.`
          : project.status === "Under construction"
          ? `Under construction: pay in construction-linked instalments — typically 10% booking, then slabs. In India, GST applies on under-construction units; in Dubai, confirm the escrow account so your money is released only against progress.`
          : `New launch: lowest entry price but longest wait. Book only after the project's RERA registration is live on ${reraPortal} and the builder's escrow/account structure is confirmed.`,
      },
      {
        heading: "Title & RERA checks",
        body: isDubai
          ? `Verify the project and unit on Dubai REST: title deed, RERA project status, escrow account and service-charge history. Ask for the developer NOC on resale.`
          : `Pull the encumbrance certificate for the survey number, confirm the project's RERA registration and sanctioned plan on ${reraPortal}, check bank liens/NOC on the unit, and the occupancy certificate before possession.`,
      },
      {
        heading: "Rent & yield",
        body: `At the indicative ${city.yieldPct}% gross yield, a mid-priced unit here should rent for about ${money(city, rent)} a month. Net of maintenance and ${isDubai ? "service charges" : "society charges"} it will be lower — model net yield before treating rent as ROI.`,
      },
    ],
    stats: [
      { label: "Indicative price", value: `${money(city, low)}–${money(city, high)}` },
      { label: "Configs", value: project.configs },
      { label: "Status", value: project.status },
      { label: "All-in above price", value: `~${transferPct(city) + city.otherPct}%` },
    ],
    faqs: [
      {
        q: `What is the price range in ${project.builder} ${project.name}?`,
        a: `Indicatively ${money(city, low)}–${money(city, high)} for ${project.configs} units of ${project.sqft[0].toLocaleString()}–${project.sqft[1].toLocaleString()} sqft, derived from the ${project.locality} band of ${money(city, psf[0])}–${money(city, psf[1])}/sqft. Verify against recent registered transactions.`,
      },
      {
        q: `Is ${project.name} RERA registered?`,
        a: `Check the project name on ${reraPortal} — RERA registration is public, and the registration number should also appear in the builder's booking form. Never book before it's live.`,
      },
      {
        q: `Is ${project.builder} ${project.name} good for investment?`,
        a: `Judge it on three numbers: all-in entry cost (~${transferPct(city) + city.otherPct}% above price), indicative gross yield (${city.yieldPct}% → ~${money(city, rent)}/month rent on a mid-priced unit), and recent registered price trend in ${project.locality}. "Good" is your entry price versus registered transactions, not the brochure.`,
      },
      {
        q: `What charges apply above the flat price?`,
        a: `~${transferPct(city)}% stamp duty and registration (${city.stampNote}) plus ~${city.otherPct}% for ${city.otherNote} — about ${money(city, extra)} on a mid-priced unit.`,
      },
    ],
    related: [
      ratesSlug(city, project.locality),
      localitySlug(city, project.locality),
    ],
  };
}

export const PROJECT_CITIES = CITIES.filter((c) =>
  PROJECTS.some((p) => p.cityKey === c.key),
);

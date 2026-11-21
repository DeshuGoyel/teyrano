import type { Faq, SeoGuide } from "./types";

// Single source of truth for city-level transfer costs and locality price
// bands. All figures are indicative 2026 numbers for content pages — buyers
// are always pointed to the official registry/RERA/DLD portal to verify.

export type CityCosts = {
  key: string;
  name: string;
  region: string;
  currency: string;
  stampPct: number;
  stampNote: string;
  regPct: number;
  regCap?: number; // ₹ cap on registration fee
  otherPct: number; // GST / transfer / agency etc. (indicative)
  otherNote: string;
  yieldPct: number;
  cityPsf: [number, number]; // indicative ₹/sqft (AED/sqft for Dubai)
  localities: [string, number, number][]; // name, low psf, high psf
};

export const CITIES: CityCosts[] = [
  {
    key: "mumbai",
    name: "Mumbai",
    region: "Maharashtra",
    currency: "₹",
    stampPct: 6,
    stampNote: "5% stamp duty + 1% metro cess",
    regPct: 1,
    regCap: 30000,
    otherPct: 1.5,
    otherNote: "GST 1% (affordable) / 5% (under construction), society & legal ~0.5%",
    yieldPct: 2.8,
    cityPsf: [18000, 75000],
    localities: [
      ["Andheri West", 28000, 42000],
      ["Andheri East", 24000, 38000],
      ["Bandra West", 45000, 75000],
      ["Worli", 42000, 70000],
      ["Lower Parel", 38000, 65000],
      ["Powai", 26000, 40000],
      ["Malad West", 22000, 33000],
      ["Goregaon East", 22000, 34000],
      ["Borivali West", 22000, 34000],
      ["Kandivali East", 19000, 30000],
      ["Dahisar East", 16000, 25000],
      ["Jogeshwari West", 21000, 32000],
      ["Versova", 27000, 40000],
      ["Juhu", 40000, 70000],
      ["Santacruz West", 34000, 55000],
      ["Vile Parle East", 28000, 44000],
      ["Chembur", 22000, 35000],
      ["Ghatkopar West", 24000, 38000],
      ["Vikhroli", 19000, 30000],
      ["Mulund West", 20000, 32000],
      ["Bhandup West", 16000, 25000],
      ["Nahur", 15000, 23000],
      ["Kurla West", 18000, 28000],
      ["Sion", 26000, 40000],
      ["Dadar", 32000, 50000],
      ["Matunga", 30000, 48000],
      ["Wadala", 22000, 34000],
      ["Parel", 35000, 60000],
      ["Mahalaxmi", 38000, 65000],
      ["Prabhadevi", 34000, 56000],
      ["Colaba", 40000, 75000],
      ["Churchgate", 38000, 68000],
      ["Marine Lines", 35000, 60000],
      ["Girgaon", 32000, 55000],
      ["Byculla", 22000, 36000],
      ["Kemps Corner", 42000, 70000],
      ["Breach Candy", 45000, 75000],
      ["Malabar Hill", 50000, 80000],
      ["Oshiwara", 22000, 33000],
      ["Lokhandwala", 25000, 38000],
      ["Marol", 21000, 33000],
      ["Sakinaka", 17000, 26000],
      ["Chandivali", 20000, 31000],
      ["Goregaon West", 23000, 35000],
      ["Khar West", 33000, 52000],
    ],
  },
  {
    key: "navi-mumbai",
    name: "Navi Mumbai",
    region: "Maharashtra",
    currency: "₹",
    stampPct: 6,
    stampNote: "5% stamp duty + 1% metro cess",
    regPct: 1,
    regCap: 30000,
    otherPct: 1.5,
    otherNote: "GST 1% / 5% on under-construction, society & legal ~0.5%",
    yieldPct: 3.0,
    cityPsf: [9000, 30000],
    localities: [
      ["Vashi", 18000, 30000],
      ["Kharghar", 11000, 19000],
      ["Panvel", 8000, 14000],
      ["Airoli", 14000, 22000],
      ["Ghansoli", 12000, 20000],
      ["Kopar Khairane", 12000, 19000],
      ["Sanpada", 13000, 21000],
      ["Nerul", 15000, 24000],
      ["Seawoods", 15000, 25000],
      ["Ulwe", 8000, 14000],
      ["Taloja", 7000, 12000],
      ["Dronagiri", 7000, 12000],
    ],
  },
  {
    key: "thane",
    name: "Thane",
    region: "Maharashtra",
    currency: "₹",
    stampPct: 6,
    stampNote: "5% stamp duty + 1% metro cess",
    regPct: 1,
    regCap: 30000,
    otherPct: 1.5,
    otherNote: "GST 1% / 5% on under-construction, society & legal ~0.5%",
    yieldPct: 3.0,
    cityPsf: [9000, 26000],
    localities: [
      ["Thane West", 14000, 26000],
      ["Ghodbunder Road", 11000, 19000],
      ["Majiwada", 13000, 21000],
      ["Manpada", 12000, 20000],
      ["Kolshet Road", 10000, 17000],
      ["Hiranandani Estate", 12000, 20000],
      ["Brahmand", 9500, 15000],
      ["Dombivli East", 6500, 11000],
      ["Ambernath", 5500, 9000],
      ["Badlapur", 4500, 8000],
    ],
  },
  {
    key: "bangalore",
    name: "Bangalore",
    region: "Karnataka",
    currency: "₹",
    stampPct: 5.6,
    stampNote: "5.6% stamp duty (5% + cess) in urban zones",
    regPct: 1,
    otherPct: 1.2,
    otherNote: "GST 1% / 5% on under-construction, Khata & legal ~0.5%",
    yieldPct: 3.5,
    cityPsf: [6000, 16000],
    localities: [
      ["Whitefield", 8000, 14000],
      ["Koramangala", 11000, 16000],
      ["Indiranagar", 11000, 16000],
      ["HSR Layout", 9500, 14500],
      ["Electronic City", 6000, 10000],
      ["Sarjapur Road", 7000, 12000],
      ["Hebbal", 8000, 13000],
      ["Jayanagar", 9500, 14000],
      ["JP Nagar", 8000, 12500],
      ["Yelahanka", 6000, 9500],
      ["Marathahalli", 7500, 11500],
      ["Bellandur", 8000, 12500],
      ["Kadubeesanahalli", 7500, 11500],
      ["Panathur", 7000, 11000],
      ["Devanahalli", 5000, 8500],
      ["Thanisandra", 6500, 10000],
      ["RT Nagar", 7000, 10500],
      ["Malleshwaram", 10000, 15000],
      ["Rajajinagar", 8500, 12500],
      ["Basavanagudi", 8500, 12500],
      ["Bannerghatta Road", 6000, 10000],
      ["Kanakapura Road", 6000, 9500],
      ["Kengeri", 5500, 8500],
      ["Rajarajeshwari Nagar", 6500, 10000],
      ["Vijayanagar", 7500, 11000],
      ["Frazer Town", 9000, 13500],
      ["Sadashivanagar", 12000, 16000],
      ["Sanjaynagar", 7500, 11000],
      ["Sahakar Nagar", 7000, 10500],
      ["Jakkur", 7000, 10500],
      ["Hennur Road", 6500, 10000],
      ["Banaswadi", 7500, 11000],
      ["KR Puram", 5500, 8500],
      ["Mahadevapura", 7000, 11000],
      ["Varthur", 6500, 10500],
      ["Hoodi", 6500, 10000],
      ["Gunjur", 6000, 9500],
      ["Chandapura", 5000, 8000],
      ["Attibele", 4500, 7500],
      ["Hoskote", 4500, 7000],
    ],
  },
  {
    key: "pune",
    name: "Pune",
    region: "Maharashtra",
    currency: "₹",
    stampPct: 6,
    stampNote: "5% stamp duty + 1% metro cess",
    regPct: 1,
    regCap: 30000,
    otherPct: 1.5,
    otherNote: "GST 1% / 5% on under-construction, society & legal ~0.5%",
    yieldPct: 3.4,
    cityPsf: [6500, 16000],
    localities: [
      ["Baner", 10000, 15000],
      ["Hinjewadi", 7500, 12000],
      ["Kharadi", 9000, 14000],
      ["Wakad", 8000, 12000],
      ["Viman Nagar", 9500, 14000],
      ["Kalyani Nagar", 10000, 15000],
      ["Koregaon Park", 10500, 16000],
      ["Magarpatta", 8500, 12500],
      ["Hadapsar", 7000, 10500],
      ["Aundh", 9000, 13500],
      ["Balewadi", 8500, 12500],
      ["Pashan", 7500, 11000],
      ["Sus", 7000, 10500],
      ["Bavdhan", 8000, 12000],
      ["Warje", 6000, 9000],
      ["Sinhagad Road", 6000, 9000],
      ["NIBM Road", 7500, 11000],
      ["Undri", 6000, 9000],
      ["Kondhwa", 6000, 9000],
      ["Wagholi", 5500, 8500],
      ["Dhanori", 6000, 9000],
      ["Lohegaon", 6000, 9000],
      ["Keshav Nagar", 7000, 10000],
      ["Moshi", 5500, 8500],
      ["Punawale", 6500, 9500],
      ["Tathawade", 7500, 11000],
      ["Ravet", 6500, 9500],
      ["Bhosari", 6000, 9000],
      ["Chinchwad", 6500, 9500],
      ["Kothrud", 8000, 12000],
    ],
  },
  {
    key: "gurugram",
    name: "Gurugram",
    region: "Haryana",
    currency: "₹",
    stampPct: 7,
    stampNote: "7% in urban areas (5% concession band for women in some zones)",
    regPct: 1,
    otherPct: 1.5,
    otherNote: "GST 1% / 5% on under-construction, EDC/IDC & legal ~1%",
    yieldPct: 3.2,
    cityPsf: [7000, 20000],
    localities: [
      ["DLF Phase 1", 12000, 18000],
      ["DLF Phase 2", 12000, 18000],
      ["DLF Phase 3", 11000, 17000],
      ["DLF Phase 4", 12000, 19000],
      ["DLF Phase 5", 13000, 20000],
      ["Golf Course Road", 14000, 20000],
      ["Golf Course Extension Road", 10000, 15500],
      ["Sohna Road", 8500, 13000],
      ["Sector 49", 8500, 12500],
      ["Sector 57", 9000, 13500],
      ["Sector 65", 9500, 14500],
      ["Sector 67", 9000, 14000],
      ["Dwarka Expressway", 8500, 13500],
      ["Sector 102", 7500, 11500],
      ["Sector 104", 7500, 11500],
      ["New Gurgaon Sector 92", 6000, 9500],
      ["Manesar", 5000, 8000],
      ["MG Road", 10000, 15000],
      ["Cyber City", 11000, 17000],
      ["Sushant Lok", 9500, 14500],
      ["South City 1", 9500, 14000],
      ["Sohna", 5500, 9000],
    ],
  },
  {
    key: "noida",
    name: "Noida",
    region: "Uttar Pradesh",
    currency: "₹",
    stampPct: 7,
    stampNote: "7% stamp duty (1% concession for women in UP)",
    regPct: 1,
    otherPct: 1.2,
    otherNote: "GST 1% / 5% on under-construction, society & legal ~0.5%",
    yieldPct: 3.3,
    cityPsf: [5500, 13000],
    localities: [
      ["Sector 78", 7000, 10500],
      ["Sector 100", 6500, 10000],
      ["Sector 128", 8000, 13000],
      ["Sector 137", 6500, 10000],
      ["Sector 150", 6000, 9500],
      ["Sector 168", 5500, 9000],
      ["Sector 74", 7000, 10500],
      ["Sector 75", 6500, 10000],
      ["Sector 110", 6000, 9500],
      ["Sector 143", 5500, 9000],
      ["Sector 44", 9000, 13000],
      ["Sector 50", 7500, 11000],
      ["Sector 62", 6500, 10000],
      ["Sector 125", 7000, 11000],
      ["Sector 93", 7500, 11500],
      ["Sector 107", 7000, 11000],
      ["Greater Noida West", 4500, 7500],
      ["Pari Chowk Greater Noida", 4500, 7500],
      ["Yamuna Expressway Authority", 3500, 6000],
      ["Noida Extension", 4500, 7000],
    ],
  },
  {
    key: "hyderabad",
    name: "Hyderabad",
    region: "Telangana",
    currency: "₹",
    stampPct: 4,
    stampNote: "4% stamp duty (via Dharani portal)",
    regPct: 0.5,
    regCap: 20000,
    otherPct: 1.5,
    otherNote: "1.5% transfer duty, GST 1% / 5% on under-construction",
    yieldPct: 3.6,
    cityPsf: [5500, 14000],
    localities: [
      ["Gachibowli", 7000, 11000],
      ["Kondapur", 6500, 10000],
      ["Madhapur", 7000, 11000],
      ["HITEC City", 7500, 12000],
      ["Jubilee Hills", 10000, 14000],
      ["Banjara Hills", 9500, 14000],
      ["Manikonda", 5500, 8500],
      ["Miyapur", 5000, 8000],
      ["Kukatpally", 5500, 8500],
      ["Bachupally", 5000, 8000],
      ["Nizampet", 4500, 7500],
      ["Tellapur", 5500, 9000],
      ["Nallagandla", 6000, 9500],
      ["Kokapet", 6000, 10000],
      ["Gandipet", 5000, 8500],
      ["Financial District", 6500, 10500],
      ["Nanakramguda", 6000, 10000],
      ["Attapur", 4500, 7500],
      ["Uppal", 4500, 7500],
      ["Kompally", 4000, 7000],
      ["Shamshabad", 3500, 6000],
      ["Adibatla", 3500, 6000],
      ["Ghatkesar", 3500, 5500],
      ["Pocharam", 3500, 5500],
      ["Bowenpally", 5000, 8000],
    ],
  },
  {
    key: "chennai",
    name: "Chennai",
    region: "Tamil Nadu",
    currency: "₹",
    stampPct: 5,
    stampNote: "about 5% stamp duty in Tamil Nadu",
    regPct: 1,
    otherPct: 1.2,
    otherNote: "GST 1% / 5% on under-construction, patta & legal ~0.5%",
    yieldPct: 3.4,
    cityPsf: [5000, 13000],
    localities: [
      ["Sholinganallur OMR", 6000, 9500],
      ["Perungudi OMR", 6500, 10000],
      ["Thoraipakkam OMR", 6500, 10000],
      ["Navalur", 5500, 8500],
      ["Kelambakkam", 4500, 7000],
      ["Siruseri", 4500, 7000],
      ["Velachery", 7500, 11000],
      ["Adyar", 9000, 13000],
      ["Anna Nagar", 8000, 12000],
      ["T Nagar", 8500, 13000],
      ["Porur", 6000, 9000],
      ["Valasaravakkam", 5500, 8500],
      ["Madipakkam", 5500, 8500],
      ["Medavakkam", 5500, 8500],
      ["Pallikaranai", 5500, 8500],
      ["Tambaram", 5000, 8000],
      ["Chromepet", 5000, 8000],
      ["Guindy", 7500, 11500],
      ["Nungambakkam", 8500, 13000],
      ["Mylapore", 8000, 12000],
      ["Poonamallee", 4500, 7000],
      ["Perumbakkam", 5000, 8000],
    ],
  },
  {
    key: "kolkata",
    name: "Kolkata",
    region: "West Bengal",
    currency: "₹",
    stampPct: 6,
    stampNote: "6% stamp duty on most flats in Kolkata",
    regPct: 1,
    otherPct: 1.2,
    otherNote: "GST 1% / 5% on under-construction, society & legal ~0.5%",
    yieldPct: 3.5,
    cityPsf: [4500, 12000],
    localities: [
      ["New Town", 5500, 8500],
      ["Rajarhat", 4500, 7000],
      ["Salt Lake", 7500, 12000],
      ["EM Bypass", 6000, 9500],
      ["Behala", 4000, 6500],
      ["Jadavpur", 5000, 8000],
      ["Garia", 4500, 7000],
      ["Topsia", 5500, 8500],
      ["Alipore", 9000, 12000],
      ["Ballygunge", 8000, 12000],
      ["Howrah", 3500, 6000],
      ["Madhyamgram", 3000, 5000],
      ["Barasat", 3000, 5000],
      ["Narendrapur", 3500, 5500],
      ["Budgee Hat", 7500, 11000],
    ],
  },
  {
    key: "dubai",
    name: "Dubai",
    region: "UAE",
    currency: "AED ",
    stampPct: 4,
    stampNote: "4% DLD transfer fee",
    regPct: 0.25,
    otherPct: 2,
    otherNote: "2% agency fee + AED 4k–5k trustee + mortgage registration 0.25%",
    yieldPct: 6.5,
    cityPsf: [900, 2900],
    localities: [
      ["Downtown Dubai", 2200, 2900],
      ["Dubai Marina", 1600, 2300],
      ["JBR", 1700, 2400],
      ["Palm Jumeirah", 2000, 2900],
      ["Business Bay", 1400, 2000],
      ["JLT", 1000, 1400],
      ["Dubai Hills Estate", 1400, 2000],
      ["Arabian Ranches", 1000, 1500],
      ["JVC", 900, 1300],
      ["JVT", 950, 1350],
      ["Dubai Sports City", 850, 1200],
      ["Motor City", 900, 1250],
      ["Dubai Silicon Oasis", 750, 1100],
      ["Dubailand", 700, 1050],
      ["DAMAC Hills", 950, 1400],
      ["Town Square", 800, 1150],
      ["MBR City", 1300, 1900],
      ["Deira", 700, 1000],
      ["Bur Dubai", 700, 1000],
      ["Al Barsha", 1100, 1600],
      ["Al Furjan", 950, 1350],
      ["Dubai South", 700, 1000],
      ["DIFC", 1800, 2600],
      ["City Walk", 1800, 2600],
      ["Dubai Creek Harbour", 1300, 1850],
      ["Emaar South", 750, 1100],
      ["Tilal Al Ghaf", 1400, 2000],
      ["DubaiLand Residence Complex", 700, 1000],
    ],
  },
];

export function getCity(key: string): CityCosts | undefined {
  return CITIES.find((c) => c.key === key);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export type AreaPage = {
  slug: string;
  city: CityCosts;
  locality: string;
  psf: [number, number];
};

export function localitySlug(city: CityCosts, locality: string): string {
  return `property-in-${slugify(locality)}-${city.key}`;
}

export function ratesSlug(city: CityCosts, locality: string): string {
  return `property-rates-${slugify(locality)}-${city.key}`;
}

export type BhkPage = AreaPage & { bhk: 1 | 2 | 3 };

export function bhkSlug(city: CityCosts, locality: string, bhk: 1 | 2 | 3): string {
  return `${bhk}bhk-in-${slugify(locality)}-${city.key}`;
}

const BHK_SQFT: Record<string, [number, number, number]> = {
  india: [650, 1050, 1550],
  dubai: [750, 1200, 1800],
};

export function allBhkSlugs(): string[] {
  const out: string[] = [];
  for (const city of CITIES) {
    for (const [name] of city.localities) {
      for (const n of [1, 2, 3] as const) out.push(bhkSlug(city, name, n));
    }
  }
  return out;
}

export function getBhkPage(slug: string): BhkPage | undefined {
  const m = slug.match(/^([123])bhk-in-(.+)-([a-z]+)$/);
  if (!m) return undefined;
  const bhk = Number(m[1]) as 1 | 2 | 3;
  const city = getCity(m[3]);
  if (!city) return undefined;
  const row = city.localities.find(
    ([name]) => slugify(name) === m[2],
  );
  if (!row) return undefined;
  return { slug, city, locality: row[0], psf: [row[1], row[2]], bhk };
}

const EMI_RATE: Record<string, number> = { dubai: 0.045 / 12, india: 0.085 / 12 };

function emi(principal: number, city: CityCosts, years = 20): number {
  const r = city.key === "dubai" ? EMI_RATE.dubai : EMI_RATE.india;
  const n = years * 12;
  return Math.round((principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
}

export function buildBhkGuide(p: BhkPage): SeoGuide {
  const { city, locality, psf, bhk } = p;
  const isDubai = city.key === "dubai";
  const area = BHK_SQFT[isDubai ? "dubai" : "india"][bhk - 1];
  const label = isDubai ? `${bhk} BHK (${bhk}BR)` : `${bhk} BHK`;
  const low = psf[0] * area;
  const high = psf[1] * area;
  const mid = (low + high) / 2;
  const extra = (allInPct(city) / 100) * mid;
  const loan = mid * 0.8;
  const rent = (city.yieldPct / 100 / 12) * mid;
  const localityBuy = localitySlug(city, locality);

  return {
    slug: p.slug,
    keyword: `${bhk} bhk in ${locality}, ${city.name} price`,
    title: `${label} Price in ${locality} ${city.name} (2026) — Cost, EMI & All-In`,
    description: `${label} in ${locality}, ${city.name}: indicative ${money(city, low)}–${money(city, high)} (${area.toLocaleString()} sqft at ${money(city, psf[0])}–${money(city, psf[1])}/sqft), EMI on 80% loan, ~${allInPct(city)}% transfer charges and title checks.`,
    h1: `${label} price in ${locality}, ${city.name} — what you actually pay (2026)`,
    answer: `A ${label} of about ${area.toLocaleString()} sqft in ${locality} trades at ${money(city, low)}–${money(city, high)} (at ${money(city, psf[0])}–${money(city, psf[1])}/sqft). Add ~${allInPct(city)}% (${money(city, extra)} on a mid-priced unit) for stamp duty, registration and ${isDubai ? "agency and trustee fees" : "GST and society charges"}. With 20% down, the EMI on an 80% loan is roughly ${money(city, emi(loan, city))} a month.`,
    sections: [
      {
        heading: `${label} price in ${locality}`,
        body: `Typical ${label} size here is about ${area.toLocaleString()} sqft. At the indicative band of ${money(city, psf[0])}–${money(city, psf[1])} per sqft, expect ${money(city, low)}–${money(city, high)} — the spread comes from tower age, floor, view and builder. Benchmark the exact unit against recent registered transactions, not asking price.`,
      },
      {
        heading: `All-in cost and EMI`,
        body: `Above the price, budget ~${transferPct(city)}% transfer (${city.stampNote}; registration ${city.regPct}%${city.regCap ? ` capped at ${inr(city.regCap)}` : ""}) plus ~${city.otherPct}% for ${city.otherNote}. On a mid-priced ${label} that is ${money(city, extra)}. With 20% down payment, the EMI on an 80% loan of ${money(city, loan)} is about ${money(city, emi(loan, city))} a month (${isDubai ? "4.5%" : "8.5%"}, 20 years).`,
      },
      {
        heading: `Rent vs buy for a ${label} in ${locality}`,
        body: `The same home should rent for about ${money(city, rent)} a month at the indicative ${city.yieldPct}% gross yield. Buying with 20% down costs roughly ${money(city, emi(loan, city))} a month in EMI plus maintenance — so renting starts cheaper; buying wins on principal build-up and price growth. Run both with your own numbers.`,
      },
      {
        heading: `Checks before you book a ${label} here`,
        body: isDubai
          ? `Verify the title deed and RERA project status on Dubai REST, the escrow account for off-plan, the developer NOC on resale, and service-charge history for the tower.`
          : `Encumbrance certificate for the survey number, RERA registration and sanctioned plan for the project, bank-lien/NOC check on the unit, and the building's occupancy certificate — all before the booking amount.`,
      },
    ],
    stats: [
      { label: `${label} size (typical)`, value: `~${area.toLocaleString()} sqft` },
      { label: "Price band", value: `${money(city, low)}–${money(city, high)}` },
      { label: "EMI (80% loan, 20y)", value: `~${money(city, emi(loan, city))}/mo` },
      { label: "All-in above price", value: `~${allInPct(city)}%` },
    ],
    faqs: [
      {
        q: `What is the price of a ${bhk} BHK in ${locality}?`,
        a: `About ${money(city, low)}–${money(city, high)} for a typical ${area.toLocaleString()} sqft unit, at indicative rates of ${money(city, psf[0])}–${money(city, psf[1])}/sqft. Verify the specific project against recent registered transactions.`,
      },
      {
        q: `What is the EMI for a ${label} in ${locality}?`,
        a: `On 20% down and an 80% loan (${money(city, loan)} on a mid-priced unit) at ${isDubai ? "4.5%" : "8.5%"} for 20 years, roughly ${money(city, emi(loan, city))} a month. Add maintenance and ${isDubai ? "service charges" : "society charges"}.`,
      },
      {
        q: `How much extra cash do I need above the ${label} price?`,
        a: `~${allInPct(city)}% above price — ${money(city, extra)} on a mid-priced unit: ${city.stampPct}% stamp duty, ${city.regPct}% registration, ${city.otherNote}.`,
      },
      {
        q: `Is a ${label} in ${locality} good for rent?`,
        a: `Indicative gross yield is ${city.yieldPct}% — about ${money(city, rent)} a month rent on a mid-priced unit. Net yield is lower after charges; compare with the locality average before deciding.`,
      },
    ],
    related: [
      localityBuy,
      ratesSlug(city, locality),
      bhk === 3 ? bhkSlug(city, locality, 2) : bhkSlug(city, locality, 3),
    ],
  };
}

export function getAreaPage(slug: string): AreaPage | undefined {
  const isRates = slug.startsWith("property-rates-");
  for (const city of CITIES) {
    for (const [name, low, high] of city.localities) {
      if (slug === localitySlug(city, name)) {
        return { slug, city, locality: name, psf: [low, high] };
      }
      if (isRates && slug === ratesSlug(city, name)) {
        return { slug, city, locality: name, psf: [low, high] };
      }
    }
  }
  return undefined;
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

function regFee(city: CityCosts, price: number): number {
  if (city.regCap) return Math.min((city.regPct / 100) * price, city.regCap);
  return (city.regPct / 100) * price;
}

function allInPct(city: CityCosts): number {
  return transferPct(city) + city.otherPct;
}

function unitSize(): number {
  return 1000; // 1,000 sqft worked example
}

/* ---------- Locality buying page ---------- */

export function buildLocalityGuide(p: AreaPage): SeoGuide {
  const { city, locality, psf } = p;
  const area = unitSize();
  const lowPrice = psf[0] * area;
  const highPrice = psf[1] * area;
  const midPrice = (lowPrice + highPrice) / 2;
  const extra = (allInPct(city) / 100) * midPrice;
  const rentMo = (city.yieldPct / 100 / 12) * midPrice;
  const isDubai = city.key === "dubai";
  const slug = localitySlug(city, locality);

  return {
    slug,
    keyword: `property in ${locality}, ${city.name}`,
    title: `Property in ${locality} ${city.name} (2026) — Price, All-In Cost & Title Checks`,
    description: `Buying property in ${locality}, ${city.name}? Indicative ${money(city, psf[0])}–${money(city, psf[1])}/sqft, the full ${city.stampPct + city.regPct}% transfer stack on top, rental yield and the title checks to run before you book.`,
    h1: `Property in ${locality}, ${city.name} — costs, title checks & what to verify (2026)`,
    answer: `${locality} trades at an indicative ${money(city, psf[0])}–${money(city, psf[1])} per sqft in 2026, so a ${area.toLocaleString()} sqft home runs about ${money(city, lowPrice)}–${money(city, highPrice)}. Budget another ~${allInPct(city)}% above price for stamp duty, registration and ${isDubai ? "agency and trustee fees" : "GST and society charges"} — ${money(city, extra)} on a mid-priced unit. ${isDubai ? "Freehold titles are verified on the Dubai REST app." : "Verify the title on the registration portal and RERA site before paying any booking amount."}`,
    sections: [
      {
        heading: `What a home costs in ${locality} (2026)`,
        body: `Indicative rates sit between ${money(city, psf[0])} and ${money(city, psf[1])} per sqft. A ${area.toLocaleString()} sqft apartment therefore spans ${money(city, lowPrice)}–${money(city, highPrice)} depending on tower age, floor, view and builder. Rates vary street by street in ${locality} — always sanity-check a specific project against recent registrations, not asking prices.`,
      },
      {
        heading: `The real cost stack above the price`,
        body: `${city.name} adds roughly ${transferPct(city)}% transfer cost (${city.stampNote}; registration ${city.regPct}%${city.regCap ? ` capped at ${inr(city.regCap)}` : ""}) plus ~${city.otherPct}% for ${city.otherNote}. On a ${money(city, midPrice)} purchase that is about ${money(city, extra)} above the ticket price — price this in before comparing projects, because two similar flats can differ by lakhs in all-in cost.`,
      },
      {
        heading: `Title & RERA checks specific to ${locality}`,
        body: isDubai
          ? `Confirm the project and unit on Dubai REST (title deed, RERA project status, escrow account), ask for the seller's title deed and NOC from the developer, and check service-charge history for the tower. Off-plan: verify the escrow account and construction-linked payment plan before any instalment.`
          : `Pull the encumbrance certificate for the survey number, confirm the project's RERA registration and sanctioned plan, check for bank liens/NOC on the unit, and verify the seller's tax clearance and the building's occupancy certificate. In ${city.region === "Maharashtra" ? "Maharashtra, run the search on IGR Maharashtra and MahaRERA" : `run the search on the ${city.region} registration portal and the state RERA site`} before the booking amount.`,
      },
      {
        heading: `Rental yield in ${locality}`,
        body: `At ${city.yieldPct}% indicative gross yield, a ${money(city, midPrice)} home in ${locality} should rent for about ${money(city, rentMo)} a month. Net yield after maintenance, ${isDubai ? "service charges and DEWA" : "property management and society charges"} will be lower — model it with your own numbers before treating rent as ROI.`,
      },
    ],
    stats: [
      { label: "Indicative rate", value: `${money(city, psf[0])}–${money(city, psf[1])}/sqft` },
      { label: `Transfer cost`, value: `~${transferPct(city)}%` },
      { label: "All-in above price", value: `~${allInPct(city)}%` },
      { label: "Gross rental yield", value: `${city.yieldPct}%` },
    ],
    faqs: [
      {
        q: `Is ${locality} a good investment in 2026?`,
        a: `${locality} sits in the ${money(city, psf[0])}–${money(city, psf[1])}/sqft band with an indicative gross yield near ${city.yieldPct}%. "Good" depends on your entry price versus recent registrations and your holding period — compare specific projects on all-in cost, not asking price, before deciding.`,
      },
      {
        q: `How much cash do I need above the flat price in ${locality}?`,
        a: `Roughly ${allInPct(city)}% above price: ${city.stampPct}% stamp duty, ${city.regPct}% registration${isDubai ? ", 2% agency and trustee fees" : ", GST on under-construction units, society and legal charges"}. On a ${money(city, midPrice)} home that is about ${money(city, extra)}.`,
      },
      {
        q: `Can I verify a ${locality} property title online?`,
        a: isDubai
          ? `Yes — Dubai REST shows the title deed, RERA project status and escrow details. Ask for the developer NOC and check the service-charge history before you sign.`
          : `Yes — the encumbrance certificate and deed search on the ${city.region} registration portal, the project's RERA registration on the state RERA site, and the bank-lien check with the seller's lender together cover most title risk.`,
      },
      {
        q: `What can I skip when buying in ${locality}?`,
        a: `Nothing in the title chain: skip only paid "verification agents" — the checks above are free or low-cost. What you can negotiate is the asking price itself: benchmark against recent registered transactions in the same tower, not listed prices.`,
      },
    ],
    related: [
      "property-in-andheri-west-mumbai",
      "hidden-charges-buying-flat-india",
      "verify-property-title-online-india",
    ],
  };
}

/* ---------- Locality rates page ---------- */

export function buildRatesGuide(p: AreaPage): SeoGuide {
  const { city, locality, psf } = p;
  const mid = (psf[0] + psf[1]) / 2;
  const cityMid = (city.cityPsf[0] + city.cityPsf[1]) / 2;
  const delta = Math.round(((mid - cityMid) / cityMid) * 100);
  const sizes = [500, 800, 1000, 1500];
  const slug = ratesSlug(city, locality);

  return {
    slug,
    keyword: `property rates in ${locality}, ${city.name}`,
    title: `Property Rates in ${locality} ${city.name} (2026) — ₹/sqft, Trends & Yield`,
    description: `Current indicative property rates in ${locality}, ${city.name}: ${money(city, psf[0])}–${money(city, psf[1])} per sqft, worked prices for 500–1,500 sqft homes, yield math and how ${locality} compares with the ${city.name} average.`,
    h1: `Property rates in ${locality}, ${city.name} — 2026 price guide`,
    answer: `${locality} trades at an indicative ${money(city, psf[0])}–${money(city, psf[1])} per sqft in 2026 — about ${delta >= 0 ? `${delta}% above` : `${Math.abs(delta)}% below`} the ${city.name} city average of ${money(city, cityMid)}/sqft. That puts a 1,000 sqft home at ${money(city, psf[0] * 1000)}–${money(city, psf[1] * 1000)}. Rates here are indicative — verify a specific project against recent registered transactions.`,
    sections: sizes.map((s) => ({
      heading: `${s.toLocaleString()} sqft home in ${locality}`,
      body: `At ${money(city, psf[0])}–${money(city, psf[1])}/sqft, a ${s.toLocaleString()} sqft home lists around ${money(city, psf[0] * s)}–${money(city, psf[1] * s)}. Add ~${allInPct(city)}% (${city.stampNote}, ${city.regPct}% registration, ${city.otherNote}) for the true all-in figure.`,
    })).concat([
      {
        heading: `${locality} vs ${city.name} average`,
        body: `The ${city.name} mid-band is about ${money(city, cityMid)}/sqft; ${locality}'s mid-band of ${money(city, mid)}/sqft is ${delta >= 0 ? `${delta}% above` : `${Math.abs(delta)}% below`} it. A premium usually tracks metro access, school density and builder quality — check whether the premium is justified by recent registrations in the same micro-market.`,
      },
    ]),
    stats: [
      { label: "Rate band", value: `${money(city, psf[0])}–${money(city, psf[1])}/sqft` },
      { label: "vs city average", value: `${delta >= 0 ? "+" : ""}${delta}%` },
      { label: "1,000 sqft price", value: `${money(city, psf[0] * 1000)}–${money(city, psf[1] * 1000)}` },
      { label: "Gross yield", value: `${city.yieldPct}%` },
    ],
    faqs: [
      {
        q: `What is the rate per sqft in ${locality}?`,
        a: `Indicatively ${money(city, psf[0])}–${money(city, psf[1])} per sqft in 2026. The spread covers age of construction, floor, view and builder — benchmark the exact project against recent registered transactions.`,
      },
      {
        q: `Are ${locality} prices rising or falling in 2026?`,
        a: `We publish indicative bands, not forecasts. The honest method: pull the last 6–12 months of registered transactions for the project's survey number on the ${city.key === "dubai" ? "DLD" : city.region} portal and compare like-for-like units.`,
      },
      {
        q: `Which is costlier — ${locality} or central ${city.name}?`,
        a: `${locality}'s mid-band is ${money(city, mid)}/sqft versus the city mid-band of ${money(city, cityMid)}/sqft — ${delta >= 0 ? `${delta}% above` : `${Math.abs(delta)}% below`} the average. Central micro-markets trade above the city average; emerging corridors below.`,
      },
      {
        q: `How do I check the actual transaction rate for a project?`,
        a: city.key === "dubai"
          ? `Use the Dubai REST app or DLD's transaction search for the building's registered sales over the last 6–12 months.`
          : `Search the project or survey number on the ${city.region} registration portal's market-value/valuation tool and pull the encumbrance certificate for real registered values.`,
      },
    ],
    related: [
      localitySlug(city, locality),
      "stamp-duty-registration-charges-mumbai",
      "price-per-sqft-compare-projects",
    ],
  };
}

/* ---------- City vs city pages ---------- */

export type VsPair = { a: string; b: string };

export const VS_PAIRS: VsPair[] = [
  { a: "mumbai", b: "bangalore" },
  { a: "mumbai", b: "pune" },
  { a: "mumbai", b: "gurugram" },
  { a: "mumbai", b: "dubai" },
  { a: "bangalore", b: "pune" },
  { a: "bangalore", b: "hyderabad" },
  { a: "bangalore", b: "gurugram" },
  { a: "bangalore", b: "dubai" },
  { a: "gurugram", b: "noida" },
  { a: "pune", b: "hyderabad" },
  { a: "hyderabad", b: "chennai" },
  { a: "hyderabad", b: "dubai" },
];

export function vsSlug(a: CityCosts, b: CityCosts): string {
  return `${a.key}-vs-${b.key}`;
}

export function getVsPair(slug: string): [CityCosts, CityCosts] | undefined {
  const pair = VS_PAIRS.find((p) => vsSlug(getCity(p.a)!, getCity(p.b)!) === slug);
  if (!pair) return undefined;
  return [getCity(pair.a)!, getCity(pair.b)!];
}

function vsFaq(a: CityCosts, b: CityCosts): Faq[] {
  return [
    {
      q: `Which city has lower transfer costs, ${a.name} or ${b.name}?`,
      a: `${a.name}: ~${transferPct(a)}% stamp + registration (${a.stampNote}). ${b.name}: ~${transferPct(b)}% (${b.stampNote}). ${transferPct(a) <= transferPct(b) ? a.name : b.name} is the lighter transfer-cost city of the two.`,
    },
    {
      q: `Which gives better rental yield, ${a.name} or ${b.name}?`,
      a: `Indicative gross yields: ${a.name} ${a.yieldPct}% vs ${b.name} ${b.yieldPct}%. Net yield after maintenance and taxes will be lower in both — model your own numbers.`,
    },
    {
      q: `Is buying in ${a.name} cheaper than ${b.name}?`,
      a: `Entry price differs by micro-market, not city. Compare all-in cost per project: price + ~${transferPct(a)}%/${transferPct(b)}% transfer + ${a.otherPct}%/${b.otherPct}% other charges. A "cheaper" city with a heavier transfer stack can cost more all-in.`,
    },
    {
      q: `Can I compare two specific projects across these cities?`,
      a: `Yes — Teyrano's Comparison Desk puts listings from different cities side by side on all-in cost, cash outflow till possession and the ProofBar 7-point audit, so INR and AED are never mixed up numerically.`,
    },
  ];
}

export function buildVsGuide(a: CityCosts, b: CityCosts): SeoGuide {
  const slug = vsSlug(a, b);
  const rows = [
    {
      heading: "Transfer costs above the price",
      body: `${a.name}: ~${transferPct(a)}% (${a.stampNote}; registration ${a.regPct}%${a.regCap ? ` capped at ${inr(a.regCap)}` : ""}). ${b.name}: ~${transferPct(b)}% (${b.stampNote}; registration ${b.regPct}%). Add ${a.otherPct}% / ${b.otherPct}% respectively for ${a.otherNote} / ${b.otherNote}.`,
    },
    {
      heading: "Entry price (₹/sqft)",
      body: `${a.name} trades at ${money(a, a.cityPsf[0])}–${money(a, a.cityPsf[1])}/sqft; ${b.name} at ${money(b, b.cityPsf[0])}–${money(b, b.cityPsf[1])}/sqft (indicative 2026 bands). ${a.key === "dubai" || b.key === "dubai" ? "Dubai figures are AED — never numerically compare them with ₹/sqft; compare all-in cost on a common budget instead." : "Micro-markets inside each city span far wider than the city band — benchmark the project, not the city."}`,
    },
    {
      heading: "Rental yield",
      body: `${a.name}: ${a.yieldPct}% indicative gross. ${b.name}: ${b.yieldPct}%. Higher yield usually means weaker price-growth history or higher running costs — read both before choosing.`,
    },
    {
      heading: "Worked example: a mid-band 1,000 sqft home",
      body: `${a.name}: ${money(a, a.cityPsf[0] * 1000)}–${money(a, a.cityPsf[1] * 1000)} plus ~${transferPct(a) + a.otherPct}% = about ${money(a, a.cityPsf[0] * 1000 * (1 + (transferPct(a) + a.otherPct) / 100))}–${money(a, a.cityPsf[1] * 1000 * (1 + (transferPct(a) + a.otherPct) / 100))} all-in. ${b.name}: ${money(b, b.cityPsf[0] * 1000)}–${money(b, b.cityPsf[1] * 1000)} plus ~${transferPct(b) + b.otherPct}% = about ${money(b, b.cityPsf[0] * 1000 * (1 + (transferPct(b) + b.otherPct) / 100))}–${money(b, b.cityPsf[1] * 1000 * (1 + (transferPct(b) + b.otherPct) / 100))} all-in.`,
    },
  ];

  return {
    slug,
    keyword: `${a.name} vs ${b.name} property`,
    title: `${a.name} vs ${b.name} Property (2026) — Transfer Costs, ₹/sqft & Yield`,
    description: `${a.name} vs ${b.name} for buyers: stamp duty + registration (${transferPct(a)}% vs ${transferPct(b)}%), indicative per-sqft bands, rental yield and the all-in cost on a 1,000 sqft home.`,
    h1: `${a.name} vs ${b.name} — which city costs you less in 2026?`,
    answer: `Transfer costs: ${a.name} ~${transferPct(a)}% vs ${b.name} ~${transferPct(b)}%. Indicative rates: ${money(a, a.cityPsf[0])}–${money(a, a.cityPsf[1])}/sqft vs ${money(b, b.cityPsf[0])}–${money(b, b.cityPsf[1])}/sqft. Gross yields: ${a.yieldPct}% vs ${b.yieldPct}%. The right answer depends on the specific project's all-in cost — price the stack above the ticket, not just the ticket.`,
    sections: rows,
    stats: [
      { label: `${a.name} transfer`, value: `~${transferPct(a)}%` },
      { label: `${b.name} transfer`, value: `~${transferPct(b)}%` },
      { label: `${a.name} yield`, value: `${a.yieldPct}%` },
      { label: `${b.name} yield`, value: `${b.yieldPct}%` },
    ],
    faqs: vsFaq(a, b),
    related: [
      localitySlug(a, a.localities[0][0]),
      localitySlug(b, b.localities[0][0]),
      "construction-linked-vs-down-payment-plans",
    ],
  };
}

export function allAreaSlugs(): string[] {
  const out: string[] = [];
  for (const city of CITIES) {
    for (const [name] of city.localities) {
      out.push(localitySlug(city, name), ratesSlug(city, name));
    }
  }
  return out;
}

export function allVsSlugs(): string[] {
  return VS_PAIRS.map((p) => vsSlug(getCity(p.a)!, getCity(p.b)!));
}

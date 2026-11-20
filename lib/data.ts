export type AuditStatus = "pass" | "warn" | "fail";

export interface AuditPoint {
  status: AuditStatus;
  detail: string;
}

export interface ProofBarAudit {
  titleClear: AuditPoint;
  builderRera: AuditPoint;
  registryValuation: AuditPoint;
  lienNoc: AuditPoint;
  taxClearance: AuditPoint;
  occupancyCert: AuditPoint;
  builderTrack: AuditPoint;
}

export interface PaymentMilestone {
  label: string;
  pct: number;
}

export interface Property {
  id: string;
  name: string;
  locality: string;
  city: string;
  country: "IN" | "AE";
  builder: string;
  config: string;
  sqft: number;
  possession: string;
  basePrice: number;
  currency: "INR" | "AED";
  stampDutyPct: number;
  registrationPct: number;
  agencyFeePct: number;
  legalVettingFee: number;
  downPaymentPct: number;
  paymentPlan: PaymentMilestone[];
  audit: ProofBarAudit;
}

const P = (
  status: AuditStatus,
  detail: string
): AuditPoint => ({ status, detail });

export const PROPERTIES: Property[] = [
  {
    id: "tr-mum-101",
    name: "Aurum Heights Tower B",
    locality: "Chembur",
    city: "Mumbai",
    country: "IN",
    builder: "Rustomjee",
    config: "3 BHK · 1,210 sqft",
    sqft: 1210,
    possession: "Dec 2027",
    basePrice: 4_23_00_000,
    currency: "INR",
    stampDutyPct: 6,
    registrationPct: 1,
    agencyFeePct: 2,
    legalVettingFee: 35_000,
    downPaymentPct: 10,
    paymentPlan: [
      { label: "On booking", pct: 10 },
      { label: "Plinth complete", pct: 10 },
      { label: "5th slab", pct: 15 },
      { label: "10th slab", pct: 15 },
      { label: "Brickwork done", pct: 20 },
      { label: "On possession", pct: 30 },
    ],
    audit: {
      titleClear: P("pass", "Freehold, single owner, 30-yr search clean"),
      builderRera: P("pass", "MahaRERA P51800047123, valid to 2027"),
      registryValuation: P("warn", "Asking 7% above last registry in society"),
      lienNoc: P("pass", "No active lien · NOC recorded"),
      taxClearance: P("pass", "Municipal tax paid to Q3 2026"),
      occupancyCert: P("warn", "OC expected with possession, not yet issued"),
      builderTrack: P("pass", "14 projects delivered on time since 2016"),
    },
  },
  {
    id: "tr-mum-102",
    name: "Serenity Bay Phase 2",
    locality: "Wadala",
    city: "Mumbai",
    country: "IN",
    builder: "Lodha",
    config: "3 BHK · 1,340 sqft",
    sqft: 1340,
    possession: "Mar 2028",
    basePrice: 4_61_00_000,
    currency: "INR",
    stampDutyPct: 6,
    registrationPct: 1,
    agencyFeePct: 2,
    legalVettingFee: 35_000,
    downPaymentPct: 20,
    paymentPlan: [
      { label: "On booking", pct: 20 },
      { label: "Foundation", pct: 15 },
      { label: "8th slab", pct: 20 },
      { label: "Finishes", pct: 20 },
      { label: "On possession", pct: 25 },
    ],
    audit: {
      titleClear: P("pass", "Freehold, conveyed land, clean chain"),
      builderRera: P("pass", "MahaRERA P51900023456, valid to 2028"),
      registryValuation: P("pass", "Asking within 1% of registry comps"),
      lienNoc: P("fail", "Active bank lien (HDFC ₹2.1 Cr) · NOC pending"),
      taxClearance: P("pass", "Municipal tax paid to Q3 2026"),
      occupancyCert: P("pass", "Revised OC filed, staged certification"),
      builderTrack: P("pass", "Top-3 Mumbai builder, 98% on-time record"),
    },
  },
  {
    id: "tr-ggn-201",
    name: "Ivory Sky Residences",
    locality: "Sector 65",
    city: "Gurugram",
    country: "IN",
    builder: "Pioneer Urban",
    config: "3 BHK · 1,650 sqft",
    sqft: 1650,
    possession: "Jun 2027",
    basePrice: 3_88_00_000,
    currency: "INR",
    stampDutyPct: 7,
    registrationPct: 1,
    agencyFeePct: 2,
    legalVettingFee: 35_000,
    downPaymentPct: 10,
    paymentPlan: [
      { label: "On booking", pct: 10 },
      { label: "20% construction", pct: 20 },
      { label: "50% construction", pct: 20 },
      { label: "80% construction", pct: 20 },
      { label: "On possession", pct: 30 },
    ],
    audit: {
      titleClear: P("warn", "Joint ownership · both sellers must sign"),
      builderRera: P("pass", "HRERA 092OF2026, valid to 2027"),
      registryValuation: P("pass", "Priced 3% below registry comps"),
      lienNoc: P("pass", "No active lien · NOC recorded"),
      taxClearance: P("fail", "Property tax arrears for 2024-25"),
      occupancyCert: P("pass", "OC issued for Phase 1"),
      builderTrack: P("warn", "2 of last 6 projects delayed 8-14 months"),
    },
  },
  {
    id: "tr-dxb-301",
    name: "Marina Glass Q3",
    locality: "Dubai Marina",
    city: "Dubai",
    country: "AE",
    builder: "Select Group",
    config: "2 BR · 1,180 sqft",
    sqft: 1180,
    possession: "Sep 2027",
    basePrice: 2_450_000,
    currency: "AED",
    stampDutyPct: 4,
    registrationPct: 0.25,
    agencyFeePct: 2,
    legalVettingFee: 5_000,
    downPaymentPct: 20,
    paymentPlan: [
      { label: "On booking", pct: 20 },
      { label: "20% built", pct: 10 },
      { label: "40% built", pct: 10 },
      { label: "60% built", pct: 10 },
      { label: "80% built", pct: 10 },
      { label: "On handover", pct: 40 },
    ],
    audit: {
      titleClear: P("pass", "Freehold, DLD title deed verified"),
      builderRera: P("pass", "DLD RERA project ID 48221, escrow account active"),
      registryValuation: P("warn", "Asking 5% above last 4 Marina transfers"),
      lienNoc: P("pass", "No active lien · developer NOC on file"),
      taxClearance: P("pass", "No municipal arrears (AED 0 balance)"),
      occupancyCert: P("pass", "Building completion certificate filed"),
      builderTrack: P("pass", "11 Marina towers delivered since 2014"),
    },
  },
  {
    id: "tr-dxb-302",
    name: "Creek Horizon Villas",
    locality: "Dubai Creek Harbour",
    city: "Dubai",
    country: "AE",
    builder: "Emaar",
    config: "3 BR villa · 2,400 sqft",
    sqft: 2400,
    possession: "Feb 2028",
    basePrice: 4_100_000,
    currency: "AED",
    stampDutyPct: 4,
    registrationPct: 0.25,
    agencyFeePct: 2,
    legalVettingFee: 5_000,
    downPaymentPct: 10,
    paymentPlan: [
      { label: "On booking", pct: 10 },
      { label: "25% built", pct: 10 },
      { label: "50% built", pct: 15 },
      { label: "75% built", pct: 15 },
      { label: "On handover", pct: 50 },
    ],
    audit: {
      titleClear: P("pass", "Freehold plot, Emaar master title clean"),
      builderRera: P("pass", "DLD RERA project ID 61907, escrow account active"),
      registryValuation: P("pass", "Asking 2% below last Creek transfers"),
      lienNoc: P("warn", "Developer instalment plan · NOC after 40% paid"),
      taxClearance: P("pass", "No municipal arrears (AED 0 balance)"),
      occupancyCert: P("warn", "Off-plan, OC due at handover"),
      builderTrack: P("pass", "Master developer of Creek Harbour"),
    },
  },
];

export function getProperty(id: string): Property | undefined {
  return PROPERTIES.find((p) => p.id === id);
}

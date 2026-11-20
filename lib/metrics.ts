import { PROPERTIES, type Property, type ProofBarAudit } from "./data";

const AUDIT_KEYS: (keyof ProofBarAudit)[] = [
  "titleClear",
  "builderRera",
  "registryValuation",
  "lienNoc",
  "taxClearance",
  "occupancyCert",
  "builderTrack",
];

export const AUDIT_LABELS: Record<keyof ProofBarAudit, string> = {
  titleClear: "Title clear",
  builderRera: "Builder RERA approved",
  registryValuation: "Registry price fair",
  lienNoc: "Lien / NOC status",
  taxClearance: "Municipal tax clearance",
  occupancyCert: "Occupancy certificate",
  builderTrack: "Builder delivery record",
};

export interface Metrics {
  pricePerSqft: number;
  stampDuty: number;
  registrationFee: number;
  agencyFee: number;
  allInCost: number;
  allInOverBase: number;
  downPayment: number;
  outflowTillPossession: number;
  outflowSchedule: { label: string; pct: number; amount: number }[];
  auditScore: { pass: number; warn: number; fail: number; total: number };
}

export function computeMetrics(p: Property): Metrics {
  const pricePerSqft = Math.round(p.basePrice / p.sqft);
  const stampDuty = Math.round((p.basePrice * p.stampDutyPct) / 100);
  const registrationFee = Math.round((p.basePrice * p.registrationPct) / 100);
  const agencyFee = Math.round((p.basePrice * p.agencyFeePct) / 100);
  const allInCost =
    p.basePrice + stampDuty + registrationFee + agencyFee + p.legalVettingFee;

  const outflowSchedule = p.paymentPlan.map((m) => ({
    ...m,
    amount: Math.round((p.basePrice * m.pct) / 100),
  }));
  const downPayment = outflowSchedule[0]?.amount ?? 0;
  const outflowTillPossession = outflowSchedule.reduce(
    (s, m) => s + m.amount,
    0
  );

  const pass = AUDIT_KEYS.filter((k) => p.audit[k].status === "pass").length;
  const warn = AUDIT_KEYS.filter((k) => p.audit[k].status === "warn").length;
  const fail = AUDIT_KEYS.filter((k) => p.audit[k].status === "fail").length;

  return {
    pricePerSqft,
    stampDuty,
    registrationFee,
    agencyFee,
    allInCost,
    allInOverBase: allInCost - p.basePrice,
    downPayment,
    outflowTillPossession,
    outflowSchedule,
    auditScore: { pass, warn, fail, total: AUDIT_KEYS.length },
  };
}

export type WithMetrics<T> = T & { metrics: Metrics };

export interface CompareResponse {
  properties: WithMetrics<Property>[];
  best: {
    allInCost: string | null;
    pricePerSqft: string | null;
    auditScore: string | null;
  };
}

export function buildComparison(ids: string[]): CompareResponse {
  const properties = ids
    .map((id) => PROPERTIES.find((p) => p.id === id))
    .filter((p): p is Property => Boolean(p))
    .map((p) => ({ ...p, metrics: computeMetrics(p) }));

  if (properties.length < 2) {
    return { properties, best: { allInCost: null, pricePerSqft: null, auditScore: null } };
  }

  const minAllIn = Math.min(...properties.map((p) => p.metrics.allInCost));
  const minPsf = Math.min(...properties.map((p) => p.metrics.pricePerSqft));
  const maxScore = Math.max(
    ...properties.map((p) => p.metrics.auditScore.pass)
  );

  return {
    properties,
    best: {
      allInCost:
        properties.filter((p) => p.metrics.allInCost === minAllIn).length > 1
          ? null
          : properties.find((p) => p.metrics.allInCost === minAllIn)!.id,
      pricePerSqft:
        properties.filter((p) => p.metrics.pricePerSqft === minPsf).length > 1
          ? null
          : properties.find((p) => p.metrics.pricePerSqft === minPsf)!.id,
      auditScore:
        properties.filter((p) => p.metrics.auditScore.pass === maxScore)
          .length > 1
          ? null
          : properties.find((p) => p.metrics.auditScore.pass === maxScore)!.id,
    },
  };
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const aed = new Intl.NumberFormat("en-AE", {
  style: "currency",
  currency: "AED",
  maximumFractionDigits: 0,
});

export function money(amount: number, currency: "INR" | "AED"): string {
  return currency === "INR" ? inr.format(amount) : aed.format(amount);
}

export function shortMoney(amount: number, currency: "INR" | "AED"): string {
  if (currency === "AED") return aed.format(amount);
  if (amount >= 10_000_00) return `₹${(amount / 100_000).toFixed(1)} L`;
  return inr.format(amount);
}

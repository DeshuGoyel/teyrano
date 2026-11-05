// All-in cost model for the buyer app (docs/DESIGN_BUYER.md). Pure, no I/O.
// TODO(S05/backend): transaction-fee/registry rules are illustrative percentages,
// not a connected calculator - every figure rendered from here must carry "Estimate".
// One function is shared by the card, the listing-page PriceBox and the compare table,
// so the same listing can never show two different totals (a load-bearing AC).
import type { FxTable, SampleListing } from '../types';

export interface CostLine {
  key: string;
  label: string;
  amount: number; // in the listing's own currency
  govt: boolean; // a government/registry charge, not a service fee (drives the compare row)
}

export interface CostBreakdown {
  currency: SampleListing['currency'];
  listPrice: number;
  lines: CostLine[]; // purchase-side extras (tax/registration/agency), each an estimate
  total: number; // listPrice + sum(lines)
  rulesVersion: string; // which published rules the percentages imitate
  reviewedOn: string; // last date the illustration was reviewed
}

// Illustrative purchase-side fees per market, mirroring the pack reference
// (design/home_v3.html costFor()). Rates are percentages of the list price and
// `fixed` is a flat amount. Not legal/tax advice - a simplified sample rule set.
const RULES: Record<
  SampleListing['country'],
  {
    version: string;
    reviewed: string;
    rates: { key: string; label: string; pct: number; fixed: number; govt: boolean }[];
  }
> = {
  AE: {
    version: 'AE-buyer-illustrative-v1',
    reviewed: '2026-01-15',
    rates: [
      { key: 'dld', label: 'DLD transfer fee (estimate, 4%)', pct: 0.04, fixed: 0, govt: true },
      { key: 'agency', label: 'Agency fee + VAT (estimate, 2.1%)', pct: 0.021, fixed: 0, govt: false },
      { key: 'trustee', label: 'Trustee & admin (estimate)', pct: 0, fixed: 4580, govt: false },
    ],
  },
  IN: {
    version: 'IN-buyer-illustrative-v1',
    reviewed: '2026-01-15',
    rates: [
      { key: 'stamp', label: 'Stamp duty (estimate, sample 6%)', pct: 0.06, fixed: 0, govt: true },
      { key: 'registration', label: 'Registration (estimate, capped)', pct: 0, fixed: 30000, govt: true },
      { key: 'legal', label: 'Legal & misc. (estimate, 0.5%)', pct: 0.005, fixed: 0, govt: false },
    ],
  },
  GB: {
    version: 'GB-buyer-illustrative-v1',
    reviewed: '2026-01-15',
    rates: [{ key: 'sdltd', label: 'Stamp duty land tax (estimate)', pct: 0.05, fixed: 0, govt: true }],
  },
  US: {
    version: 'US-buyer-illustrative-v1',
    reviewed: '2026-01-15',
    rates: [{ key: 'closing', label: 'Closing costs (estimate)', pct: 0.03, fixed: 0, govt: false }],
  },
};

/** The single source of the all-in figure. Same input => same output, always. */
export function allInCost(listing: SampleListing, _fx: FxTable): CostBreakdown {
  const rule = RULES[listing.country];
  const lines: CostLine[] = rule.rates
    .map((r) => ({ key: r.key, label: r.label, amount: Math.round(listing.price * r.pct + r.fixed), govt: r.govt }))
    .filter((l) => l.amount > 0); // a zero fee (e.g. GST not applicable) is not shown
  const extras = lines.reduce((sum, l) => sum + l.amount, 0);
  return {
    currency: listing.currency,
    listPrice: listing.price,
    lines,
    total: listing.price + extras,
    rulesVersion: rule.version,
    reviewedOn: rule.reviewed,
  };
}

/** Convert a breakdown total to USD for the cross-currency compare table. */
export function totalInUsd(breakdown: CostBreakdown, fx: FxTable): number {
  const rate = fx.toUsd[breakdown.currency];
  return Math.round(breakdown.total * rate);
}

/** The government/registry portion of a breakdown (stamp/DLD/SDLT), for the compare row. */
export function govtFeesUsd(breakdown: CostBreakdown, fx: FxTable): number {
  const govt = breakdown.lines.filter((l) => l.govt).reduce((s, l) => s + l.amount, 0);
  return Math.round(govt * fx.toUsd[breakdown.currency]);
}

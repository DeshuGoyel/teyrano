// Shared types for the BUYER app (src/browse, src/components/ui). Frontend-only;
// nothing here is a backend contract. Every listing is sample data (isSample: true).

export type Currency = 'INR' | 'AED' | 'GBP' | 'USD';

// Passport codes are illustrative; eligibility here is a documented heuristic
// (see eligibility.ts), NOT the real rules table (that is S06/backend, unwired).
export type PassportCode = 'IN' | 'GB' | 'AE' | 'US' | 'SG';

export interface Passport {
  code: PassportCode;
  label: string; // "Indian (NRI)"
  flag: string; // emoji
}

export type CheckStatus = 'passed' | 'in-progress' | 'exception';

export interface HomeCheck {
  key: string;
  name: string; // plain-language name
  status: CheckStatus;
  source?: string; // where a passed check came from
  detail?: string; // one-sentence tooltip
}

// A listing the buyer app renders. `isSample` is always true in this build and is
// load-bearing: the UI must show a SAMPLE chip wherever it renders one.
export interface SampleListing {
  id: string;
  slug: string;
  title: string;
  city: string;
  country: 'IN' | 'AE' | 'GB' | 'US';
  currency: Currency;
  price: number; // in `currency`, list price
  areaSqft: number;
  beds: number;
  baths: number;
  freehold: boolean; // area type for eligibility heuristic
  goldenVisa: boolean;
  categories: string[];
  photos: { url: string; alt: string }[];
  checks: HomeCheck[]; // length up to 7; passed count drives the ProofBar
  // approximate location only - never a precise pin (honesty + pack rule)
  lat: number;
  lng: number;
  isSample: true;
}

export interface FxTable {
  // units of USD per 1 unit of currency (INR/USD etc.). date makes the estimate honest.
  toUsd: Record<Currency, number>;
  date: string;
}

// Grid filtering shared by Home and Search. Budget is compared in a single INR
// equivalent so a mixed-city grid sorts on one scale; the UI still shows each price in
// the buyer's own currency. Pure, no I/O.
import type { PassportCode, SampleListing } from '../types';
import { canBuy } from './eligibility';
import { convertMoney } from '../store';

export interface Filters {
  city: string;
  category: string;
  budget: string; // '0' | '1' | '2' | '3'
  beds: number;
  onlyBuyable: boolean;
  passport: PassportCode;
}

function inrEquiv(l: SampleListing): number {
  return Math.round(convertMoney(l.price, l.currency, 'INR'));
}

function withinBudget(l: SampleListing, budget: string): boolean {
  const v = inrEquiv(l);
  if (budget === '1') return v < 2e7;
  if (budget === '2') return v >= 2e7 && v < 5e7;
  if (budget === '3') return v >= 5e7;
  return true;
}

export function matches(l: SampleListing, f: Filters): boolean {
  if (f.city !== 'all' && l.city !== f.city) return false;
  if (f.category !== 'all' && !l.categories.includes(f.category)) return false;
  if (l.beds < f.beds) return false;
  if (!withinBudget(l, f.budget)) return false;
  if (f.onlyBuyable && canBuy(f.passport, l).verdict === 'not-allowed') return false;
  return true;
}

export function applyFilters(listings: SampleListing[], f: Filters): SampleListing[] {
  return listings.filter((l) => matches(l, f));
}

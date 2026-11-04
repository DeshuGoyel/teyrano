import { describe, it, expect } from 'vitest';
import { allInCost, totalInUsd, govtFeesUsd } from './cost';
import { proofSummary, CHECK_SLOTS } from './checks';
import type { FxTable, HomeCheck, SampleListing } from '../types';

const fx: FxTable = { toUsd: { INR: 0.012, AED: 0.27, GBP: 1.27, USD: 1 }, date: '2026-01-15' };

function listing(over: Partial<SampleListing>): SampleListing {
  return {
    id: 'x', slug: 'x', title: 't', city: 'c', country: 'IN', currency: 'INR',
    price: 8_500_000, areaSqft: 1, beds: 1, baths: 1, freehold: true, goldenVisa: false,
    categories: [], photos: [], checks: [], lat: 0, lng: 0, isSample: true, ...over,
  };
}

describe('single all-in cost function (card == detail == compare)', () => {
  it('is deterministic: the same fn, called as the card/detail/compare would, agrees', () => {
    const home = listing({});
    const fromCard = allInCost(home, fx);
    const fromDetail = allInCost(home, fx);
    const fromCompare = allInCost(home, fx);
    expect(fromCard.total).toBe(fromDetail.total);
    expect(fromDetail.total).toBe(fromCompare.total);
  });

  it('adds illustrative extras on top of the list price for India', () => {
    const c = allInCost(listing({ country: 'IN', currency: 'INR', price: 8_500_000 }), fx);
    // 6% stamp (510000) + 30000 registration cap + 0.5% legal (42500) = 582500.
    expect(c.lines.reduce((s, l) => s + l.amount, 0)).toBe(582_500);
    expect(c.total).toBe(8_500_000 + 582_500);
    expect(c.rulesVersion).toContain('IN');
  });

  it('converts a total to USD for the cross-currency compare', () => {
    const c = allInCost(listing({ country: 'AE', currency: 'AED', price: 1_950_000 }), fx);
    expect(totalInUsd(c, fx)).toBe(Math.round(c.total * 0.27));
  });

  it('separates government/registry fees from service fees (compare "Govt. fees" row)', () => {
    // India: stamp 6% (510000) + registration 30000 are govt; legal 0.5% is not.
    const inr = allInCost(listing({ country: 'IN', currency: 'INR', price: 8_500_000 }), fx);
    expect(govtFeesUsd(inr, fx)).toBe(Math.round((510_000 + 30_000) * fx.toUsd.INR));
    // UAE: only the DLD transfer fee is govt; agency and trustee are service fees.
    const aed = allInCost(listing({ country: 'AE', currency: 'AED', price: 1_950_000 }), fx);
    expect(govtFeesUsd(aed, fx)).toBe(Math.round(Math.round(1_950_000 * 0.04) * fx.toUsd.AED));
  });
});

describe('ProofBar invariant', () => {
  const mk = (passed: number, total = CHECK_SLOTS): HomeCheck[] =>
    Array.from({ length: total }, (_, i) => ({
      key: `c${i}`, name: `check ${i}`, status: i < passed ? 'passed' : 'in-progress',
    })) as HomeCheck[];

  it('draws exactly 7 segments and never hides a check', () => {
    expect(proofSummary(mk(7)).segments).toBe(7);
    expect(proofSummary(mk(5, 5)).segments).toBe(7); // only 5 present, still 7 slots
  });

  it('filled count equals passed count', () => {
    expect(proofSummary(mk(7)).verifiedCount).toBe(7);
    expect(proofSummary(mk(5)).verifiedCount).toBe(5);
  });

  it('in-progress label equals 7 - passed', () => {
    expect(proofSummary(mk(7)).inProgressLabel).toBe(0);
    expect(proofSummary(mk(5)).inProgressLabel).toBe(2);
  });
});

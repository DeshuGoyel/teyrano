import { describe, it, expect } from 'vitest';
import { canBuy } from './eligibility';
import type { SampleListing } from '../types';

function listing(over: Partial<SampleListing>): SampleListing {
  return {
    id: 'x', slug: 'x', title: 't', city: 'c', country: 'IN', currency: 'INR',
    price: 1, areaSqft: 1, beds: 1, baths: 1, freehold: true, goldenVisa: false,
    categories: [], photos: [], checks: [], lat: 0, lng: 0, isSample: true, ...over,
  };
}

describe('eligibility heuristic (canBuy passport switch)', () => {
  const mumbai = listing({ city: 'Mumbai', country: 'IN' });
  const bengaluru = listing({ city: 'Bengaluru', country: 'IN' });
  const dubai = listing({ city: 'Dubai', country: 'AE', currency: 'AED', freehold: true });

  it('blocks a British passport on Indian residential homes', () => {
    expect(canBuy('GB', mumbai).verdict).toBe('not-allowed');
    expect(canBuy('GB', bengaluru).verdict).toBe('not-allowed');
  });

  it('allows an Indian passport on Indian homes', () => {
    expect(canBuy('IN', mumbai).verdict).toBe('allowed');
  });

  it('allows a British passport in a Dubai freehold zone', () => {
    expect(canBuy('GB', dubai).verdict).toBe('allowed');
  });

  it('shows conditions for a non-freehold UAE area', () => {
    expect(canBuy('GB', listing({ country: 'AE', freehold: false })).verdict).toBe('conditions');
  });

  it('is open for GB and US markets', () => {
    expect(canBuy('IN', listing({ country: 'GB' })).verdict).toBe('allowed');
    expect(canBuy('SG', listing({ country: 'US' })).verdict).toBe('allowed');
  });

  it('always returns a rule sentence', () => {
    expect(canBuy('GB', mumbai).rule.length).toBeGreaterThan(0);
  });
});

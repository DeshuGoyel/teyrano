import { describe, expect, it } from 'vitest';
import {
  BUYER_PLAN_STORAGE_KEY,
  MAX_PRIVATE_NOTE_LENGTH,
  clearPrivateOfferDraft,
  moveRankedId,
  normalizeBuyerPlan,
  normalizeOfferDraft,
  parseBuyerPlan,
  readBuyerPlan,
  reconcileBuyerPlan,
  removeListingFromBuyerPlan,
  savePrivateOfferDraft,
  writeBuyerPlan,
  type BuyerPlanStorage,
  type PrivateBuyerPlan,
} from './buyerPlan';

function memoryStorage(initial: Record<string, string> = {}): BuyerPlanStorage & { values: Record<string, string> } {
  const values = { ...initial };
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
  };
}

const plan = (rankedIds: string[] = ['home-a', 'home-b']): PrivateBuyerPlan => ({
  rankedIds,
  offers: {
    'home-a': { amount: '1250000.50', currency: 'AED', note: 'Subject to a viewing.' },
  },
});

describe('device-local buyer ranking and offer planning', () => {
  it('accepts only positive bounded amounts, three-letter currencies, and short notes', () => {
    expect(normalizeOfferDraft({ amount: '1250000.50', currency: 'AED', note: 'Check the title first.' }))
      .toEqual({ amount: '1250000.50', currency: 'AED', note: 'Check the title first.' });
    for (const amount of ['', '0', '-10', '1e5', '1234567890123456', '1.12345', 'Infinity']) {
      expect(normalizeOfferDraft({ amount, currency: 'AED', note: '' })).toBeNull();
    }
    expect(normalizeOfferDraft({ amount: '5', currency: 'USD', note: 'x'.repeat(MAX_PRIVATE_NOTE_LENGTH + 1) })).toBeNull();
    expect(normalizeOfferDraft({ amount: '5', currency: 'usd', note: '' })).toBeNull();
    expect(normalizeOfferDraft({ amount: 5, currency: 'USD', note: '' })).toBeNull();
  });

  it('keeps draft currencies independent and never converts an amount', () => {
    const saved = savePrivateOfferDraft(plan(), ['home-a', 'home-b'], 'home-b', {
      amount: '200000', currency: 'USD', note: 'Compare only with USD homes.',
    });
    expect(saved?.offers['home-b']).toEqual({ amount: '200000', currency: 'USD', note: 'Compare only with USD homes.' });
    expect(saved?.offers['home-a']).toEqual(plan().offers['home-a']);
  });

  it('moves only within the saved-home order and leaves boundary moves unchanged', () => {
    const moved = moveRankedId(plan(), ['home-a', 'home-b'], 'home-b', -1);
    expect(moved.rankedIds).toEqual(['home-b', 'home-a']);
    expect(moveRankedId(moved, ['home-a', 'home-b'], 'home-b', -1).rankedIds).toEqual(['home-b', 'home-a']);
    expect(moveRankedId(plan(), ['home-a', 'home-b'], 'not-saved', 1).rankedIds).toEqual(['home-a', 'home-b']);
  });

  it('reconciles new and removed shortlist IDs and drops drafts for homes no longer saved', () => {
    const reconciled = reconcileBuyerPlan(plan(), ['home-b', 'home-c']);
    expect(reconciled.rankedIds).toEqual(['home-b', 'home-c']);
    expect(reconciled.offers).toEqual({});
    expect(removeListingFromBuyerPlan(plan(), 'home-a')).toEqual({ rankedIds: ['home-b'], offers: {} });
  });

  it('clears a single draft without changing other ranking data', () => {
    const withTwo = savePrivateOfferDraft(plan(), ['home-a', 'home-b'], 'home-b', {
      amount: '900', currency: 'INR', note: '',
    });
    expect(withTwo).not.toBeNull();
    const cleared = clearPrivateOfferDraft(withTwo!, ['home-a', 'home-b'], 'home-a');
    expect(cleared.rankedIds).toEqual(['home-a', 'home-b']);
    expect(cleared.offers).toEqual({ 'home-b': { amount: '900', currency: 'INR', note: '' } });
  });

  it('reads and writes only validated versioned rank and draft data', () => {
    const storage = memoryStorage();
    expect(writeBuyerPlan(plan(), storage)).toBe(true);
    expect(storage.values[BUYER_PLAN_STORAGE_KEY]).toContain('1250000.50');
    expect(readBuyerPlan(storage)).toEqual(plan());
    expect(parseBuyerPlan('{bad')).toEqual({ rankedIds: [], offers: {} });
    expect(normalizeBuyerPlan({
      rankedIds: ['home-a', '../bad', 'home-a'],
      offers: {
        'home-a': { amount: '12', currency: 'AED', note: '' },
        '../bad': { amount: '100', currency: 'AED', note: '' },
        'home-b': { amount: '2e4', currency: 'USD', note: '' },
      },
    })).toEqual({ rankedIds: ['home-a'], offers: { 'home-a': { amount: '12', currency: 'AED', note: '' } } });
  });

  it('does not throw or claim success when browser storage is unavailable', () => {
    const brokenStorage: BuyerPlanStorage = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    expect(readBuyerPlan(brokenStorage)).toEqual({ rankedIds: [], offers: {} });
    expect(writeBuyerPlan(plan(), brokenStorage)).toBe(false);
  });
});

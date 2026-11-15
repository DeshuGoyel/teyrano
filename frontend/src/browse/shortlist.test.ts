import { describe, expect, it } from 'vitest';
import {
  MAX_SHORTLIST_ITEMS,
  SHORTLIST_STORAGE_KEY,
  normalizeShortlistIds,
  parseShortlist,
  readShortlist,
  toggleShortlistId,
  writeShortlist,
  type ShortlistStorage,
} from './shortlist';

function memoryStorage(initial: Record<string, string> = {}): ShortlistStorage & { values: Record<string, string> } {
  const values = { ...initial };
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
  };
}

describe('device-local shortlist', () => {
  it('keeps unique, bounded, syntactically safe listing IDs only', () => {
    const ids = normalizeShortlistIds(['home-1', 'home-1', '../secret', 'with space', '', 'home_2', 8]);
    expect(ids).toEqual(['home-1', 'home_2']);
    expect(normalizeShortlistIds(Array.from({ length: MAX_SHORTLIST_ITEMS + 3 }, (_, index) => `home-${index}`)))
      .toHaveLength(MAX_SHORTLIST_ITEMS);
  });

  it('toggles a saved listing without changing other IDs', () => {
    expect(toggleShortlistId(['home-1', 'home-2'], 'home-2')).toEqual(['home-1']);
    expect(toggleShortlistId(['home-1'], 'home-2')).toEqual(['home-1', 'home-2']);
    expect(toggleShortlistId(['home-1'], '../invalid')).toEqual(['home-1']);
  });

  it('reads and writes only the versioned ID list and recovers from malformed storage', () => {
    const storage = memoryStorage();
    expect(writeShortlist(['home-1', 'home-1'], storage)).toBe(true);
    expect(storage.values[SHORTLIST_STORAGE_KEY]).toBe('["home-1"]');
    expect(readShortlist(storage)).toEqual(['home-1']);
    expect(parseShortlist('{broken')).toEqual([]);
    expect(parseShortlist('{"homes":["home-1"]}')).toEqual([]);
  });

  it('does not throw or claim a write succeeded when browser storage fails', () => {
    const brokenStorage: ShortlistStorage = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    };
    expect(readShortlist(brokenStorage)).toEqual([]);
    expect(writeShortlist(['home-1'], brokenStorage)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import {
  MAX_PROPERTY_COLLECTIONS,
  MAX_PROPERTY_COLLECTION_ITEMS,
  MAX_PROPERTY_COLLECTION_NAME_LENGTH,
  PROPERTY_COLLECTIONS_STORAGE_KEY,
  createPropertyCollection,
  deletePropertyCollection,
  normalizePropertyCollections,
  parsePropertyCollections,
  readPropertyCollections,
  renamePropertyCollection,
  setPropertyCollectionListing,
  validatePropertyCollectionName,
  writePropertyCollections,
  type PropertyCollection,
  type PropertyCollectionStorage,
} from './collections';

function memoryStorage(initial: Record<string, string> = {}): PropertyCollectionStorage & { values: Record<string, string> } {
  const values = { ...initial };
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
  };
}

const seed: PropertyCollection[] = [{ id: 'collection-1', name: 'Dubai options', listingIds: ['home-1'] }];

describe('private browser-local property collections', () => {
  it('normalizes collection IDs, names, listing IDs, and collection bounds', () => {
    const result = normalizePropertyCollections([
      { id: 'collection-1', name: '  Dubai options  ', listingIds: ['home-1', 'home-1', '../private', 'home-2'], clientName: 'ignored' },
      { id: 'collection-2', name: 'dubai OPTIONS', listingIds: ['home-3'] },
      { id: 'bad id', name: 'Invalid ID', listingIds: ['home-4'] },
      { id: 'collection-3', name: 'Invalid home', listingIds: ['with space', 4] },
    ]);
    expect(result).toEqual([
      { id: 'collection-1', name: 'Dubai options', listingIds: ['home-1', 'home-2'] },
      { id: 'collection-3', name: 'Invalid home', listingIds: [] },
    ]);
    expect(normalizePropertyCollections(Array.from({ length: MAX_PROPERTY_COLLECTIONS + 4 }, (_, index) => ({
      id: `collection-${index}`,
      name: `Group ${index}`,
      listingIds: [],
    })))).toHaveLength(MAX_PROPERTY_COLLECTIONS);
    expect(normalizePropertyCollections([{ id: 'collection-max', name: 'Max group', listingIds: Array.from(
      { length: MAX_PROPERTY_COLLECTION_ITEMS + 5 }, (_, index) => `home-${index}`,
    ) }])[0]?.listingIds).toHaveLength(MAX_PROPERTY_COLLECTION_ITEMS);
  });

  it('validates names and creates only uniquely named, bounded collections', () => {
    expect(validatePropertyCollectionName('  ', seed)).toBe('empty');
    expect(validatePropertyCollectionName('x'.repeat(MAX_PROPERTY_COLLECTION_NAME_LENGTH + 1), seed)).toBe('too-long');
    expect(validatePropertyCollectionName('DUBAI OPTIONS', seed)).toBe('duplicate');
    expect(validatePropertyCollectionName('Dubai options', seed, 'collection-1')).toBeNull();
    expect(createPropertyCollection(seed, 'dubai OPTIONS', 'collection-2')).toBeNull();
    expect(createPropertyCollection(seed, '  London ideas  ', 'collection-2', ['home-2', '../private']))
      .toEqual([...seed, { id: 'collection-2', name: 'London ideas', listingIds: ['home-2'] }]);
    const atLimit = Array.from({ length: MAX_PROPERTY_COLLECTIONS }, (_, index) => ({
      id: `collection-${index}`,
      name: `Group ${index}`,
      listingIds: [],
    }));
    expect(createPropertyCollection(atLimit, 'One too many', 'collection-extra')).toBeNull();
  });

  it('adds and removes only safe listing IDs from the selected collection', () => {
    const added = setPropertyCollectionListing(seed, 'collection-1', 'home-2', true);
    expect(added).toEqual([{ ...seed[0], listingIds: ['home-1', 'home-2'] }]);
    expect(setPropertyCollectionListing(added, 'collection-1', 'home-2', true)).toEqual(added);
    expect(setPropertyCollectionListing(added, 'collection-1', 'with space', true)).toEqual(added);
    expect(setPropertyCollectionListing(added, 'collection-1', 'home-1', false))
      .toEqual([{ ...seed[0], listingIds: ['home-2'] }]);
    const full: PropertyCollection[] = [{ id: 'collection-1', name: 'Dubai options', listingIds: Array.from(
      { length: MAX_PROPERTY_COLLECTION_ITEMS }, (_, index) => `home-${index}`,
    ) }];
    expect(setPropertyCollectionListing(full, 'collection-1', 'home-extra', true)).toEqual(full);
  });

  it('renames and deletes one group without changing its listings or another group', () => {
    const groups = [...seed, { id: 'collection-2', name: 'London ideas', listingIds: ['home-2'] }];
    expect(renamePropertyCollection(groups, 'collection-1', 'Dubai finalists')?.[0]).toEqual({
      id: 'collection-1', name: 'Dubai finalists', listingIds: ['home-1'],
    });
    expect(renamePropertyCollection(groups, 'collection-1', 'London ideas')).toBeNull();
    expect(deletePropertyCollection(groups, 'collection-1')).toEqual([groups[1]]);
  });

  it('stores only the collection ID, title, and public listing IDs and recovers from malformed data', () => {
    const storage = memoryStorage();
    expect(writePropertyCollections([{ ...seed[0], extra: 'not stored' } as PropertyCollection], storage)).toBe(true);
    expect(storage.values[PROPERTY_COLLECTIONS_STORAGE_KEY]).toBe('[{"id":"collection-1","name":"Dubai options","listingIds":["home-1"]}]');
    expect(readPropertyCollections(storage)).toEqual(seed);
    expect(parsePropertyCollections('{broken')).toEqual([]);
    expect(parsePropertyCollections('{"groups":[]}')).toEqual([]);
    expect(writePropertyCollections(seed, { getItem: () => null, setItem: () => { throw new Error('blocked'); } })).toBe(false);
    expect(readPropertyCollections({ getItem: () => { throw new Error('blocked'); }, setItem: () => undefined })).toEqual([]);
  });
});

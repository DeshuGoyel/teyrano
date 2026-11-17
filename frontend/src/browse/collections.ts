import { normalizeShortlistIds } from './shortlist';

export const PROPERTY_COLLECTIONS_STORAGE_KEY = 'teyrano:buyer-property-collections:v1';
export const MAX_PROPERTY_COLLECTIONS = 30;
export const MAX_PROPERTY_COLLECTION_ITEMS = 100;
export const MAX_PROPERTY_COLLECTION_NAME_LENGTH = 60;

export type PropertyCollection = {
  id: string;
  name: string;
  listingIds: string[];
};

export type CollectionNameIssue = 'empty' | 'too-long' | 'duplicate';
export type PropertyCollectionStorage = Pick<Storage, 'getItem' | 'setItem'>;

function isCollectionId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

function isListingId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

export function normalizePropertyCollections(value: unknown): PropertyCollection[] {
  if (!Array.isArray(value)) return [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const normalized: PropertyCollection[] = [];

  for (const candidate of value) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) continue;
    const row = candidate as Record<string, unknown>;
    const id = row.id;
    const rawName = row.name;
    if (!isCollectionId(id) || seenIds.has(id) || typeof rawName !== 'string') continue;
    const name = rawName.trim();
    if (!name || name.length > MAX_PROPERTY_COLLECTION_NAME_LENGTH) continue;
    const nameKey = name.toLocaleLowerCase();
    if (seenNames.has(nameKey)) continue;

    const listingIds = normalizeShortlistIds(row.listingIds).slice(0, MAX_PROPERTY_COLLECTION_ITEMS);
    seenIds.add(id);
    seenNames.add(nameKey);
    normalized.push({ id, name, listingIds });
    if (normalized.length === MAX_PROPERTY_COLLECTIONS) break;
  }
  return normalized;
}

export function parsePropertyCollections(value: string | null): PropertyCollection[] {
  if (!value) return [];
  try {
    return normalizePropertyCollections(JSON.parse(value) as unknown);
  } catch {
    return [];
  }
}

function browserStorage(): PropertyCollectionStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readPropertyCollections(storage?: PropertyCollectionStorage): PropertyCollection[] {
  try {
    const target = storage ?? browserStorage();
    return target ? parsePropertyCollections(target.getItem(PROPERTY_COLLECTIONS_STORAGE_KEY)) : [];
  } catch {
    return [];
  }
}

export function writePropertyCollections(
  collections: PropertyCollection[],
  storage?: PropertyCollectionStorage,
): boolean {
  try {
    const target = storage ?? browserStorage();
    if (!target) return false;
    target.setItem(PROPERTY_COLLECTIONS_STORAGE_KEY, JSON.stringify(normalizePropertyCollections(collections)));
    return true;
  } catch {
    return false;
  }
}

export function validatePropertyCollectionName(
  rawName: string,
  collections: PropertyCollection[],
  exceptId?: string,
): CollectionNameIssue | null {
  const name = rawName.trim();
  if (!name) return 'empty';
  if (name.length > MAX_PROPERTY_COLLECTION_NAME_LENGTH) return 'too-long';
  const nameKey = name.toLocaleLowerCase();
  if (collections.some((collection) => collection.id !== exceptId && collection.name.toLocaleLowerCase() === nameKey)) {
    return 'duplicate';
  }
  return null;
}

export function createPropertyCollectionId(): string {
  const randomId = typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  return `collection-${randomId}`;
}

export function createPropertyCollection(
  collections: PropertyCollection[],
  name: string,
  id: string,
  listingIds: unknown = [],
): PropertyCollection[] | null {
  const current = normalizePropertyCollections(collections);
  if (current.length >= MAX_PROPERTY_COLLECTIONS || !isCollectionId(id) || current.some((collection) => collection.id === id)) return null;
  if (validatePropertyCollectionName(name, current)) return null;
  const next = [...current, {
    id,
    name: name.trim(),
    listingIds: normalizeShortlistIds(listingIds).slice(0, MAX_PROPERTY_COLLECTION_ITEMS),
  }];
  return normalizePropertyCollections(next);
}

export function renamePropertyCollection(
  collections: PropertyCollection[],
  collectionId: string,
  name: string,
): PropertyCollection[] | null {
  const current = normalizePropertyCollections(collections);
  if (!current.some((collection) => collection.id === collectionId) || validatePropertyCollectionName(name, current, collectionId)) return null;
  return normalizePropertyCollections(current.map((collection) => collection.id === collectionId
    ? { ...collection, name: name.trim() }
    : collection));
}

export function setPropertyCollectionListing(
  collections: PropertyCollection[],
  collectionId: string,
  listingId: string,
  included: boolean,
): PropertyCollection[] {
  const current = normalizePropertyCollections(collections);
  if (!isListingId(listingId)) return current;
  return normalizePropertyCollections(current.map((collection) => {
    if (collection.id !== collectionId) return collection;
    const hasListing = collection.listingIds.includes(listingId);
    if (included && !hasListing && collection.listingIds.length < MAX_PROPERTY_COLLECTION_ITEMS) {
      return { ...collection, listingIds: [...collection.listingIds, listingId] };
    }
    if (!included && hasListing) {
      return { ...collection, listingIds: collection.listingIds.filter((id) => id !== listingId) };
    }
    return collection;
  }));
}

export function deletePropertyCollection(collections: PropertyCollection[], collectionId: string): PropertyCollection[] {
  return normalizePropertyCollections(collections).filter((collection) => collection.id !== collectionId);
}

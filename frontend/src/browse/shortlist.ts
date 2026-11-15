export const SHORTLIST_STORAGE_KEY = 'teyrano:buyer-shortlist:v1';
export const MAX_SHORTLIST_ITEMS = 100;
export const MAX_COMPARE_ITEMS = 3;

export type ShortlistStorage = Pick<Storage, 'getItem' | 'setItem'>;

function isListingId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

export function normalizeShortlistIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const candidate of value) {
    if (!isListingId(candidate) || seen.has(candidate)) continue;
    seen.add(candidate);
    ids.push(candidate);
    if (ids.length === MAX_SHORTLIST_ITEMS) break;
  }
  return ids;
}

export function parseShortlist(value: string | null): string[] {
  if (!value) return [];
  try {
    return normalizeShortlistIds(JSON.parse(value) as unknown);
  } catch {
    return [];
  }
}

export function toggleShortlistId(ids: string[], id: string): string[] {
  if (!isListingId(id)) return normalizeShortlistIds(ids);
  const current = normalizeShortlistIds(ids);
  return current.includes(id)
    ? current.filter((savedId) => savedId !== id)
    : normalizeShortlistIds([...current, id]);
}

function browserStorage(): ShortlistStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readShortlist(storage?: ShortlistStorage): string[] {
  try {
    const target = storage ?? browserStorage();
    return target ? parseShortlist(target.getItem(SHORTLIST_STORAGE_KEY)) : [];
  } catch {
    return [];
  }
}

export function writeShortlist(ids: string[], storage?: ShortlistStorage): boolean {
  try {
    const target = storage ?? browserStorage();
    if (!target) return false;
    target.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(normalizeShortlistIds(ids)));
    return true;
  } catch {
    return false;
  }
}

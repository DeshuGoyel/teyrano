import { MAX_SHORTLIST_ITEMS, normalizeShortlistIds } from './shortlist';

export const BUYER_PLAN_STORAGE_KEY = 'teyrano:buyer-private-plan:v1';
export const MAX_PRIVATE_NOTE_LENGTH = 500;
const AMOUNT_PATTERN = /^(?:\d{1,15})(?:\.\d{1,4})?$/;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

export type PrivateOfferDraft = {
  amount: string;
  currency: string;
  note: string;
};

export type PrivateBuyerPlan = {
  rankedIds: string[];
  offers: Record<string, PrivateOfferDraft>;
};

export type BuyerPlanStorage = Pick<Storage, 'getItem' | 'setItem'>;

export const EMPTY_BUYER_PLAN: PrivateBuyerPlan = {
  rankedIds: [],
  offers: Object.create(null) as Record<string, PrivateOfferDraft>,
};

function browserStorage(): BuyerPlanStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function normalizeOfferDraft(value: unknown): PrivateOfferDraft | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const amount = typeof record.amount === 'string' ? record.amount.trim() : '';
  const currency = typeof record.currency === 'string' ? record.currency.trim() : '';
  const note = typeof record.note === 'string' ? record.note : '';
  if (!AMOUNT_PATTERN.test(amount) || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return null;
  if (!CURRENCY_PATTERN.test(currency) || note.length > MAX_PRIVATE_NOTE_LENGTH) return null;
  return { amount, currency, note };
}

export function normalizeBuyerPlan(value: unknown): PrivateBuyerPlan {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return EMPTY_BUYER_PLAN;
  const record = value as Record<string, unknown>;
  const rankedIds = normalizeShortlistIds(record.rankedIds);
  const offers: Record<string, PrivateOfferDraft> = Object.create(null) as Record<string, PrivateOfferDraft>;
  if (record.offers && typeof record.offers === 'object' && !Array.isArray(record.offers)) {
    for (const [id, candidate] of Object.entries(record.offers as Record<string, unknown>)) {
      if (!normalizeShortlistIds([id]).includes(id) || Object.keys(offers).length >= MAX_SHORTLIST_ITEMS) continue;
      const draft = normalizeOfferDraft(candidate);
      if (draft) offers[id] = draft;
    }
  }
  return { rankedIds, offers };
}

export function parseBuyerPlan(value: string | null): PrivateBuyerPlan {
  if (!value) return EMPTY_BUYER_PLAN;
  try {
    return normalizeBuyerPlan(JSON.parse(value) as unknown);
  } catch {
    return EMPTY_BUYER_PLAN;
  }
}

export function readBuyerPlan(storage?: BuyerPlanStorage): PrivateBuyerPlan {
  try {
    const target = storage ?? browserStorage();
    return target ? parseBuyerPlan(target.getItem(BUYER_PLAN_STORAGE_KEY)) : EMPTY_BUYER_PLAN;
  } catch {
    return EMPTY_BUYER_PLAN;
  }
}

export function writeBuyerPlan(plan: PrivateBuyerPlan, storage?: BuyerPlanStorage): boolean {
  try {
    const target = storage ?? browserStorage();
    if (!target) return false;
    target.setItem(BUYER_PLAN_STORAGE_KEY, JSON.stringify(normalizeBuyerPlan(plan)));
    return true;
  } catch {
    return false;
  }
}

export function reconcileBuyerPlan(plan: PrivateBuyerPlan, shortlistIds: string[]): PrivateBuyerPlan {
  const currentIds = normalizeShortlistIds(shortlistIds);
  const allowed = new Set(currentIds);
  const normalized = normalizeBuyerPlan(plan);
  const rankedIds = normalized.rankedIds.filter((id) => allowed.has(id));
  const rankedSet = new Set(rankedIds);
  for (const id of currentIds) {
    if (!rankedSet.has(id)) rankedIds.push(id);
  }
  const offers: Record<string, PrivateOfferDraft> = Object.create(null) as Record<string, PrivateOfferDraft>;
  for (const id of currentIds) {
    const offer = normalized.offers[id];
    if (offer) offers[id] = offer;
  }
  return { rankedIds, offers };
}

export function moveRankedId(
  plan: PrivateBuyerPlan,
  shortlistIds: string[],
  id: string,
  direction: -1 | 1,
): PrivateBuyerPlan {
  const next = reconcileBuyerPlan(plan, shortlistIds);
  const currentIndex = next.rankedIds.indexOf(id);
  const targetIndex = currentIndex + direction;
  if (currentIndex < 0 || targetIndex < 0 || targetIndex >= next.rankedIds.length) return next;
  const currentId = next.rankedIds[currentIndex];
  const targetId = next.rankedIds[targetIndex];
  if (!currentId || !targetId) return next;
  next.rankedIds[currentIndex] = targetId;
  next.rankedIds[targetIndex] = currentId;
  return next;
}

export function savePrivateOfferDraft(
  plan: PrivateBuyerPlan,
  shortlistIds: string[],
  id: string,
  draft: PrivateOfferDraft,
): PrivateBuyerPlan | null {
  const next = reconcileBuyerPlan(plan, shortlistIds);
  if (!next.rankedIds.includes(id)) return null;
  const normalized = normalizeOfferDraft(draft);
  if (!normalized) return null;
  next.offers[id] = normalized;
  return next;
}

export function clearPrivateOfferDraft(
  plan: PrivateBuyerPlan,
  shortlistIds: string[],
  id: string,
): PrivateBuyerPlan {
  const next = reconcileBuyerPlan(plan, shortlistIds);
  delete next.offers[id];
  return next;
}

export function removeListingFromBuyerPlan(plan: PrivateBuyerPlan, id: string): PrivateBuyerPlan {
  const normalized = normalizeBuyerPlan(plan);
  return {
    rankedIds: normalized.rankedIds.filter((savedId) => savedId !== id),
    offers: Object.fromEntries(Object.entries(normalized.offers).filter(([savedId]) => savedId !== id)),
  };
}

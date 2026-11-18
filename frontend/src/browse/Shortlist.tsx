import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BUYER_PLAN_STORAGE_KEY,
  clearPrivateOfferDraft,
  moveRankedId,
  parseBuyerPlan,
  readBuyerPlan,
  reconcileBuyerPlan,
  savePrivateOfferDraft,
  writeBuyerPlan,
  type PrivateBuyerPlan,
  type PrivateOfferDraft,
} from './buyerPlan';
import {
  formatCatalogueAmount,
  formatCatalogueDate,
  searchPublicCatalogue,
  type PublicCatalogueCard,
} from './publicCatalogue';
import { getCataloguePricePresentation } from './listingPrice';
import { useBuyerAssumptions } from './BuyerAssumptionsContext';
import {
  createPropertyCollection,
  createPropertyCollectionId,
  deletePropertyCollection,
  MAX_PROPERTY_COLLECTIONS,
  MAX_PROPERTY_COLLECTION_ITEMS,
  MAX_PROPERTY_COLLECTION_NAME_LENGTH,
  normalizePropertyCollections,
  readPropertyCollections,
  renamePropertyCollection,
  setPropertyCollectionListing,
  validatePropertyCollectionName,
  writePropertyCollections,
  type CollectionNameIssue,
  type PropertyCollection,
} from './collections';
import {
  compareRentalWithMonthlyBudget,
  compareRentAmount,
  estimateListingWithSharedAssumptions,
  rentPeriodLabel,
  type BuyerAssumptions,
} from './buyerAssumptions';
import { formatEstimateAmount } from './costEstimator';
import {
  MAX_COMPARE_ITEMS,
  SHORTLIST_STORAGE_KEY,
  normalizeShortlistIds,
  parseShortlist,
  readShortlist,
  toggleShortlistId,
  writeShortlist,
} from './shortlist';

type LoadState = 'loading' | 'ready' | 'error';
type LookupState = 'loading' | 'ready' | 'error';
type CatalogueLookup = {
  id: string;
  listing: PublicCatalogueCard | null;
  demo: boolean;
  snapshotAt: string;
  status: LookupState;
  error: string | null;
};
const MAX_CATALOGUE_LOOKUPS = 4;

type DeviceShortlist = {
  ids: string[];
  error: string | null;
  isSaved: (id: string) => boolean;
  toggle: (id: string) => boolean;
};

export function useDeviceShortlist(): DeviceShortlist {
  const [ids, setIds] = useState<string[]>(() => readShortlist());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const syncFromOtherTab = (event: StorageEvent) => {
      if (event.key === SHORTLIST_STORAGE_KEY || event.key === null) {
        setIds(parseShortlist(event.key === null ? null : event.newValue));
      }
    };
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, []);

  const toggle = (id: string) => {
    const next = toggleShortlistId(ids, id);
    if (!writeShortlist(next)) {
      setError('This browser did not allow local saving. No change was saved.');
      return false;
    }
    setError(null);
    setIds(next);
    return true;
  };

  return { ids, error, isSaved: (id) => ids.includes(id), toggle };
}

type DevicePropertyCollections = {
  collections: PropertyCollection[];
  error: string | null;
  create: (name: string) => boolean;
  rename: (id: string, name: string) => boolean;
  remove: (id: string) => boolean;
  setListing: (collectionId: string, listingId: string, included: boolean) => boolean;
};

export function useDevicePropertyCollections(): DevicePropertyCollections {
  const [collections, setCollections] = useState<PropertyCollection[]>(() => readPropertyCollections());
  const [error, setError] = useState<string | null>(null);

  const commit = (next: PropertyCollection[]) => {
    if (!writePropertyCollections(next)) {
      setError('This browser did not allow local saving. No collection change was saved.');
      return false;
    }
    setError(null);
    setCollections(normalizePropertyCollections(next));
    return true;
  };

  return {
    collections,
    error,
    create: (name) => {
      const next = createPropertyCollection(collections, name, createPropertyCollectionId());
      return next ? commit(next) : false;
    },
    rename: (id, name) => {
      const next = renamePropertyCollection(collections, id, name);
      return next ? commit(next) : false;
    },
    remove: (id) => commit(deletePropertyCollection(collections, id)),
    setListing: (collectionId, listingId, included) => commit(setPropertyCollectionListing(collections, collectionId, listingId, included)),
  };
}

type DeviceBuyerPlan = {
  plan: PrivateBuyerPlan;
  error: string | null;
  move: (id: string, direction: -1 | 1) => boolean;
  saveOffer: (id: string, draft: PrivateOfferDraft) => boolean;
  clearOffer: (id: string) => boolean;
  removeListing: (id: string) => boolean;
};

export function useDeviceBuyerPlan(shortlistIds: string[]): DeviceBuyerPlan {
  const idsKey = JSON.stringify(shortlistIds);
  const [plan, setPlan] = useState<PrivateBuyerPlan>(() => readBuyerPlan());
  const currentPlan = reconcileBuyerPlan(plan, shortlistIds);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const currentIds = JSON.parse(idsKey) as string[];
    const next = reconcileBuyerPlan(plan, currentIds);
    if (JSON.stringify(next) === JSON.stringify(plan)) return;
    if (!writeBuyerPlan(next)) {
      setError('This browser did not allow local saving. The ranking or private draft could not be updated.');
      return;
    }
    setError(null);
    setPlan(next);
  }, [idsKey, plan]);

  useEffect(() => {
    const currentIds = JSON.parse(idsKey) as string[];
    const syncFromOtherTab = (event: StorageEvent) => {
      if (event.key !== BUYER_PLAN_STORAGE_KEY && event.key !== null) return;
      setPlan(reconcileBuyerPlan(parseBuyerPlan(event.key === null ? null : event.newValue), currentIds));
      setError(null);
    };
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, [idsKey]);

  const commit = (next: PrivateBuyerPlan) => {
    if (!writeBuyerPlan(next)) {
      setError('This browser did not allow local saving. The ranking or private draft could not be updated.');
      return false;
    }
    setError(null);
    setPlan(next);
    return true;
  };

  return {
    plan: currentPlan,
    error,
    move: (id, direction) => commit(moveRankedId(currentPlan, shortlistIds, id, direction)),
    saveOffer: (id, draft) => {
      const next = savePrivateOfferDraft(currentPlan, shortlistIds, id, draft);
      return next ? commit(next) : false;
    },
    clearOffer: (id) => commit(clearPrivateOfferDraft(currentPlan, shortlistIds, id)),
    removeListing: (id) => commit({
      rankedIds: currentPlan.rankedIds.filter((savedId) => savedId !== id),
      offers: Object.fromEntries(Object.entries(currentPlan.offers).filter(([savedId]) => savedId !== id)),
    }),
  };
}

function useCatalogueLookups(ids: string[]) {
  const idsKey = JSON.stringify(ids);
  const [rows, setRows] = useState<CatalogueLookup[]>([]);
  const [retryRequest, setRetryRequest] = useState<{ id: string | null; version: number }>({ id: null, version: 0 });
  const previousIdsKey = useRef('');
  const retryId = retryRequest.id;
  const retryVersion = retryRequest.version;

  useEffect(() => {
    const requestedIds = JSON.parse(idsKey) as string[];
    const idsUnchanged = previousIdsKey.current === idsKey;
    previousIdsKey.current = idsKey;
    if (requestedIds.length === 0) {
      setRows([]);
      return;
    }
    const retryOne = idsUnchanged && retryVersion > 0 && retryId !== null && requestedIds.includes(retryId);
    const targetIds = retryOne ? [retryId] : requestedIds;
    const controller = new AbortController();
    setRows((current) => {
      const existing = new Map(current.map((row) => [row.id, row]));
      return requestedIds.map((id) => {
        const prior = existing.get(id);
        if (retryOne && id !== retryId && prior) return prior;
        return {
          id,
          listing: prior?.listing ?? null,
          demo: prior?.demo ?? false,
          snapshotAt: prior?.snapshotAt ?? '',
          status: 'loading' as const,
          error: null,
        };
      });
    });
    let nextIndex = 0;
    const worker = async () => {
      while (!controller.signal.aborted) {
        const id = targetIds[nextIndex++];
        if (!id) return;
        try {
          const response = await searchPublicCatalogue({ listing_id: id, page: 1, page_size: 1 }, controller.signal);
          if (controller.signal.aborted) return;
          setRows((current) => current.map((row) => row.id === id ? {
            id,
            listing: response.results.find((item) => item.id === id) ?? null,
            demo: response.demo,
            snapshotAt: response.snapshot_at,
            status: 'ready',
            error: null,
          } : row));
        } catch (reason: unknown) {
          if (controller.signal.aborted || (reason instanceof Error && reason.name === 'AbortError')) return;
          setRows((current) => current.map((row) => row.id === id ? {
            ...row,
            status: 'error',
            error: 'The catalogue could not refresh this saved home. Its current status is unknown.',
          } : row));
        }
      }
    };
    void Promise.all(Array.from({ length: Math.min(MAX_CATALOGUE_LOOKUPS, targetIds.length) }, () => worker()));
    return () => controller.abort();
  }, [idsKey, retryId, retryVersion]);

  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const currentRows = ids.map((id) => rowsById.get(id) ?? {
    id, listing: null, demo: false, snapshotAt: '', status: 'loading' as const, error: null,
  });
  const state: LoadState = currentRows.length === 0
    ? 'ready'
    : currentRows.some((row) => row.status === 'loading')
      ? 'loading'
      : currentRows.every((row) => row.status === 'error')
        ? 'error'
        : 'ready';
  const retry = (id?: string) => setRetryRequest((current) => ({ id: id ?? null, version: current.version + 1 }));
  return { rows: currentRows, state, retry };
}

function RankControls({ id, title, rank, total, move }: {
  id: string;
  title: string;
  rank: number;
  total: number;
  move: (id: string, direction: -1 | 1) => void;
}) {
  return <div className="live-rank-controls" role="group" aria-label={`Personal ranking controls for ${title}`}>
    <strong>Your priority #{rank} of {total}</strong>
    <div>
      <button type="button" className="live-secondary" aria-label={`Move up ${title} in your personal ranking`}
        disabled={rank <= 1} onClick={() => move(id, -1)}>Move up</button>
      <button type="button" className="live-secondary" aria-label={`Move down ${title} in your personal ranking`}
        disabled={rank >= total} onClick={() => move(id, 1)}>Move down</button>
    </div>
  </div>;
}

function PrivateOfferPlanner({ label, draft, listingCurrency, onSave, onClear }: {
  label: string;
  draft?: PrivateOfferDraft;
  listingCurrency: string | null;
  onSave: (value: PrivateOfferDraft) => boolean;
  onClear: () => boolean;
}) {
  const [amount, setAmount] = useState(() => draft && draft.currency === listingCurrency ? draft.amount : '');
  const [note, setNote] = useState(() => draft?.note ?? '');
  const [feedback, setFeedback] = useState('');
  const draftAmount = draft?.amount;
  const draftCurrency = draft?.currency;
  const draftNote = draft?.note ?? '';
  const currencyIsUsable = !!listingCurrency && /^[A-Z]{3}$/.test(listingCurrency);
  const draftCurrencyMismatch = !!draft && !!listingCurrency && draft.currency !== listingCurrency;

  useEffect(() => {
    setAmount(draftAmount && draftCurrency === listingCurrency ? draftAmount : '');
    setNote(draftNote);
  }, [draftAmount, draftCurrency, draftNote, listingCurrency]);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currencyIsUsable) {
      setFeedback('A current listing currency is not available, so no amount was saved.');
      return;
    }
    if (!/^(?:\d{1,15})(?:\.\d{1,4})?$/.test(amount.trim()) || Number(amount) <= 0) {
      setFeedback('Enter a positive amount with up to four decimal places.');
      return;
    }
    const saved = onSave({ amount: amount.trim(), currency: listingCurrency, note });
    setFeedback(saved ? 'Private draft saved on this browser.' : 'This browser did not save the private draft.');
  };

  const clear = () => {
    if (onClear()) {
      setAmount('');
      setNote('');
      setFeedback('Private draft cleared from this browser.');
    } else {
      setFeedback('This browser did not clear the private draft.');
    }
  };

  return <section className="live-offer-plan" aria-label={label}>
    <h3>Private offer plan</h3>
    {draftCurrencyMismatch && <p className="live-offer-warning" role="note">
      Your saved draft is {draft.currency} {draft.amount}; the current catalogue record lists {listingCurrency}. These amounts are not converted or compared. Enter a new amount in {listingCurrency} to replace it.
    </p>}
    {draft && !draftCurrencyMismatch && <p className="live-offer-saved" role="note">
      Saved private draft: {draft.currency} {draft.amount}{draft.note ? ` · Note: ${draft.note}` : ''}
    </p>}
    {!currencyIsUsable && <p className="live-offer-warning" role="note">A usable currency is not available in the refreshed listing, so an amount cannot be saved safely.</p>}
    <form onSubmit={save}>
      <label>Planned amount{currencyIsUsable ? ` (${listingCurrency})` : ''}
        <input type="text" inputMode="decimal" autoComplete="off" maxLength={20} value={amount}
          aria-label={`Private planned amount in ${currencyIsUsable ? listingCurrency : 'listing currency'}`}
          disabled={!currencyIsUsable} onChange={(event) => setAmount(event.target.value)} />
      </label>
      <label>Private planning note (optional)
        <textarea maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      <div className="live-offer-actions">
        <button type="submit" className="live-primary" disabled={!currencyIsUsable}>Save private draft</button>
        {draft && <button type="button" className="live-secondary" onClick={clear}>Clear draft</button>}
      </div>
    </form>
    {feedback && <p className="live-offer-feedback" role="status">{feedback}</p>}
  </section>;
}

function SampleNotice() {
  return <div className="live-sample-notice" role="note">Sample inventory is marked as a demonstration snapshot. It is not a live listing feed.</div>;
}

function NotInCatalogue({ id, rank, total, draft, move, clearOffer, onRemove }: {
  id: string;
  rank: number;
  total: number;
  draft?: PrivateOfferDraft;
  move: (id: string, direction: -1 | 1) => void;
  clearOffer: (id: string) => boolean;
  onRemove: () => void;
}) {
  return <article className="live-state live-empty live-shortlist-missing" aria-label={`Saved home ${id}`}>
    <RankControls id={id} title={`saved home ${id}`} rank={rank} total={total} move={move} />
    <strong>This home is not in the current active catalogue.</strong>
    <p>It may have been removed or this saved link may be out of date. Availability is unknown; this does not establish that it was sold.</p>
    {draft && <div className="live-offer-saved" role="note">
      <strong>Private draft for this saved ID: {draft.currency} {draft.amount}</strong>
      {draft.note && <p>Private note: {draft.note}</p>}
      <p>Current price, currency and availability have not been refreshed.</p>
      <button type="button" className="live-secondary" onClick={() => clearOffer(id)}>Clear private draft</button>
    </div>}
    <button type="button" className="live-secondary" onClick={onRemove}>Remove saved home</button>
  </article>;
}

function loadFailure(retry: () => void) {
  return <div className="live-state live-error" role="alert">
    <strong>Saved homes could not be refreshed.</strong>
    <p>No stored listing details are presented as current. Try again when the catalogue is reachable.</p>
    <button type="button" className="live-secondary" onClick={retry}>Try again</button>
  </div>;
}

function FailedLookup({ id, retry }: { id: string; retry: (id: string) => void }) {
  return <article className="live-state live-error live-shortlist-missing" role="alert" aria-label={`Saved home ${id} refresh failed`}>
    <strong>Could not refresh saved home {id}.</strong>
    <p>The saved ID is still here, but its current listing and availability are unknown.</p>
    <button type="button" className="live-secondary" aria-label={`Retry saved home ${id}`} onClick={() => retry(id)}>Try again</button>
  </article>;
}

export function ShortlistView({ ids, toggle, navigate, collections, addToCollection, buyerPlan, moveRanked, saveOffer, clearOffer }: {
  ids: string[];
  toggle: (id: string) => void;
  navigate: (to: string) => void;
  collections: PropertyCollection[];
  addToCollection: (collectionId: string, listingId: string) => boolean;
  buyerPlan: PrivateBuyerPlan;
  moveRanked: (id: string, direction: -1 | 1) => boolean;
  saveOffer: (id: string, draft: PrivateOfferDraft) => boolean;
  clearOffer: (id: string) => boolean;
}) {
  const { rows, state, retry } = useCatalogueLookups(ids);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const rank = new Map(buyerPlan.rankedIds.map((id, index) => [id, index + 1]));
  const orderedRows = [...rows].sort((a, b) => (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER));
  const availableIds = orderedRows.filter((row) => row.listing && row.status === 'ready').map((row) => row.id);
  const availableKey = JSON.stringify(availableIds);

  useEffect(() => {
    const available = new Set(JSON.parse(availableKey) as string[]);
    setSelectedIds((current) => current.filter((id) => available.has(id)).slice(0, MAX_COMPARE_ITEMS));
  }, [availableKey]);

  const updateSelection = (id: string, checked: boolean) => {
    setSelectedIds((current) => {
      if (!checked) return current.filter((selectedId) => selectedId !== id);
      if (current.includes(id) || current.length >= MAX_COMPARE_ITEMS) return current;
      return [...current, id];
    });
  };
  const compare = () => {
    const rankIndex = new Map(buyerPlan.rankedIds.map((id, index) => [id, index]));
    const query = new URLSearchParams();
    [...selectedIds].sort((a, b) => (rankIndex.get(a) ?? 0) - (rankIndex.get(b) ?? 0)).forEach((id) => query.append('id', id));
    navigate(`/compare?${query.toString()}`);
  };

  return <main className="live-main w live-shortlist">
    <p className="live-eyebrow">Saved on this browser</p>
    <h1>Your shortlist</h1>
    <p className="live-shortlist-intro">Rank homes in your own order and keep a possible amount and note for your planning. Your ranking is personal, not a Teyrano recommendation.</p>
    <div className="live-private-plan-notice" role="note">
      Amounts and notes are saved only in this browser's local storage; they are not sent to Teyrano or sellers. This is not an encrypted vault, and someone with access to this browser profile may be able to see them. A private draft is not a submitted bid, a legal offer, or a commitment.
    </div>
    <p className="live-shortlist-intro">Only listing IDs are stored in your shortlist. Saved homes refresh from the public catalogue when you open this page; this list is not synced to another browser or device.</p>
    {ids.length > 0 && <div className="live-compare-controls">
      <span>{selectedIds.length} of {MAX_COMPARE_ITEMS} homes selected to compare</span>
      <button className="live-primary" type="button" disabled={selectedIds.length < 2} onClick={compare}>Compare selected</button>
    </div>}
    {state === 'loading' && <p className="live-state" role="status">Refreshing saved homes from the public catalogue…</p>}
    {state === 'ready' && ids.length === 0 && <div className="live-state live-empty" role="status">
      <strong>No homes saved yet.</strong>
      <p>Save a home from the catalogue to keep its public listing ID on this browser.</p>
      <button type="button" className="live-secondary" onClick={() => navigate('/')}>Explore homes</button>
    </div>}
    {orderedRows.length > 0 && orderedRows.some((row) => row.status !== 'loading') && <>
      {orderedRows.some((row) => row.status === 'ready' && row.demo) && <SampleNotice />}
      <div className="live-shortlist-grid">
        {orderedRows.map((row) => {
          const currentRank = rank.get(row.id) ?? orderedRows.findIndex((item) => item.id === row.id) + 1;
          const move = (id: string, direction: -1 | 1) => { moveRanked(id, direction); };
          const draft = buyerPlan.offers[row.id];
          if (row.status === 'loading' && !row.listing) {
            return <article className="live-state" role="status" key={row.id}>Refreshing saved home {row.id}…</article>;
          }
          if (row.status === 'error' && !row.listing) return <FailedLookup key={row.id} id={row.id} retry={retry} />;
          if (!row.listing) return <NotInCatalogue key={row.id} id={row.id} rank={currentRank} total={ids.length} draft={draft}
            move={move} clearOffer={() => clearOffer(row.id)} onRemove={() => toggle(row.id)} />;
          const pricePresentation = getCataloguePricePresentation(row.listing);
          return <article className="live-card live-shortlist-card" key={row.id}>
            <div className="live-card-body">
              <RankControls id={row.id} title={row.listing.title} rank={currentRank} total={ids.length} move={move} />
              <p className="live-card-location">{row.listing.city}{row.listing.country_code ? ` · ${row.listing.country_code}` : ''}</p>
              <h2><a href={`#/home/${encodeURIComponent(row.id)}`} onClick={(event) => { event.preventDefault(); navigate(`/home/${encodeURIComponent(row.id)}`); }}>{row.listing.title}</a></h2>
              <p className="live-shortlist-price"><span>{pricePresentation.label}</span><strong>{pricePresentation.amount}</strong></p>
              {pricePresentation.showAllInEstimate && <p className="live-shortlist-price"><span>{row.listing.all_in.currency_mismatch ? 'Reference estimate · not converted' : 'All-in estimate'}</span><strong>{formatCatalogueAmount(row.listing.all_in.total, row.listing.all_in.currency)}</strong></p>}
              <p className="live-caveat">Catalogue snapshot: {formatCatalogueDate(row.snapshotAt) ?? 'time not supplied'}. {pricePresentation.showAllInEstimate ? 'An estimate is not a quote.' : pricePresentation.kind === 'rental' ? 'A rent period is shown only when the listing states one.' : pricePresentation.kind === 'sale' ? 'Acquisition-cost rules are unavailable for this market.' : 'Transaction type is not stated; no sale estimate is shown.'}</p>
              {row.status === 'loading' && <p className="live-state" role="status">Refreshing this saved home…</p>}
              {row.status === 'error' && <div className="live-error" role="alert">
                <p>{row.error} Showing its last successfully loaded snapshot; this is not an availability guarantee.</p>
                <button type="button" className="live-secondary" aria-label={`Retry ${row.listing.title}`} onClick={() => retry(row.id)}>Retry this home</button>
              </div>}
              <div className="live-shortlist-actions">
                <label className="live-compare-option">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(row.id)}
                    disabled={!selectedIds.includes(row.id) && selectedIds.length >= MAX_COMPARE_ITEMS}
                    onChange={(event) => updateSelection(row.id, event.target.checked)}
                  />
                  Compare this home
                </label>
                <button type="button" className="live-text-button" onClick={() => toggle(row.id)}>Remove from shortlist</button>
              </div>
              <CollectionAddControl listingId={row.id} title={row.listing.title} collections={collections}
                addToCollection={addToCollection} navigate={navigate} />
              <PrivateOfferPlanner key={`${row.id}:${row.listing.currency}`} draft={draft} listingCurrency={row.listing.currency}
                label={`Private offer planning for priority ${currentRank}`}
                onSave={(value) => saveOffer(row.id, value)} onClear={() => clearOffer(row.id)} />
            </div>
          </article>;
        })}
      </div>
      <p className="live-footnote">A catalogue snapshot is not an availability guarantee. Recorded checks are ledger entries, and cost figures remain estimates. Private plans do not affect catalogue ordering or contact a seller.</p>
    </>}
  </main>;
}

function collectionNameIssueText(issue: CollectionNameIssue | null): string | null {
  if (issue === 'empty') return 'Enter a collection name.';
  if (issue === 'too-long') return 'Use a collection name of 60 characters or fewer.';
  if (issue === 'duplicate') return 'A collection with this name already exists on this browser.';
  return null;
}

function CollectionAddControl({ listingId, title, collections, addToCollection, navigate }: {
  listingId: string;
  title: string;
  collections: PropertyCollection[];
  addToCollection: (collectionId: string, listingId: string) => boolean;
  navigate: (to: string) => void;
}) {
  const [collectionId, setCollectionId] = useState(collections[0]?.id ?? '');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!collections.some((collection) => collection.id === collectionId)) {
      setCollectionId(collections[0]?.id ?? '');
    }
  }, [collectionId, collections]);

  const selected = collections.find((collection) => collection.id === collectionId);
  const alreadyIncluded = selected?.listingIds.includes(listingId) ?? false;
  const memberships = collections.filter((collection) => collection.listingIds.includes(listingId));

  const add = () => {
    if (!selected || alreadyIncluded) return;
    if (selected.listingIds.length >= MAX_PROPERTY_COLLECTION_ITEMS) {
      setFeedback('This collection has reached its 100-home limit. Remove a home before adding another.');
      return;
    }
    setFeedback(addToCollection(selected.id, listingId)
      ? `Added ${title} to ${selected.name} on this browser.`
      : 'This browser did not save the collection change.');
  };

  return <section className="live-collection-add" aria-label={`Add ${title} to a private collection`}>
    <strong>Private collections</strong>
    {memberships.length > 0 && <p className="live-collection-membership">In: {memberships.map((collection) => collection.name).join(', ')}</p>}
    {collections.length === 0 ? <div>
      <p>No collections yet. Create one on this browser, then add saved homes to it.</p>
      <button type="button" className="live-secondary" onClick={() => navigate('/collections')}>Create a private collection</button>
    </div> : <div className="live-collection-add-controls">
      <label htmlFor={`collection-for-${listingId}`}>Choose a collection for {title}
        <select id={`collection-for-${listingId}`} value={collectionId} onChange={(event) => setCollectionId(event.target.value)}>
          <option value="">Choose a collection</option>
          {collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}
        </select>
      </label>
      <button type="button" className="live-secondary" disabled={!selected || alreadyIncluded} onClick={add}>
        {alreadyIncluded ? 'Already in this collection' : 'Add to collection'}
      </button>
    </div>}
    {feedback && <p role="status">{feedback}</p>}
  </section>;
}

export function CollectionsView({ collections, createCollection, renameCollection, deleteCollection, navigate }: {
  collections: PropertyCollection[];
  createCollection: (name: string) => boolean;
  renameCollection: (id: string, name: string) => boolean;
  deleteCollection: (id: string) => boolean;
  navigate: (to: string) => void;
}) {
  const [name, setName] = useState('');
  const [feedback, setFeedback] = useState('');

  const create = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const issue = validatePropertyCollectionName(name, collections);
    const message = collectionNameIssueText(issue);
    if (message) {
      setFeedback(message);
      return;
    }
    if (collections.length >= MAX_PROPERTY_COLLECTIONS) {
      setFeedback(`You can keep up to ${MAX_PROPERTY_COLLECTIONS} collections on this browser.`);
      return;
    }
    if (!createCollection(name)) {
      setFeedback('This browser did not save the collection. Try again.');
      return;
    }
    setName('');
    setFeedback('Collection created on this browser.');
  };

  return <main className="live-main w live-collections">
    <p className="live-eyebrow">Private to this browser</p>
    <h1>Your collections</h1>
    <p className="live-shortlist-intro">Group homes from your Teyrano shortlist into separate plans, such as different cities or buying timelines. These collections use Teyrano catalogue listing IDs only.</p>
    <div className="live-private-plan-notice" role="note">
      Collection names and membership are stored only in this browser; the collection itself is not uploaded, synced, or shared. When you open a collection, its Teyrano listing IDs are sent in read-only catalogue lookups to refresh current listing details. No client or contact details are collected. This is not an encrypted vault; someone with access to this browser profile may be able to see the local data.
    </div>
    <form className="live-collection-create" onSubmit={create}>
      <label htmlFor="new-property-collection">Create a collection
        <input id="new-property-collection" value={name} onChange={(event) => setName(event.target.value)}
          maxLength={MAX_PROPERTY_COLLECTION_NAME_LENGTH} autoComplete="off" />
      </label>
      <button type="submit" className="live-primary" disabled={collections.length >= MAX_PROPERTY_COLLECTIONS}>Create collection</button>
    </form>
    {feedback && <p className="live-collection-feedback" role="status">{feedback}</p>}
    {collections.length === 0 ? <div className="live-state live-empty" role="status">
      <strong>No collections yet.</strong>
      <p>Create a collection, then add homes to it from your shortlist. A collection is only a private grouping; it does not contact a seller or share listing details.</p>
      <button type="button" className="live-secondary" onClick={() => navigate('/shortlist')}>Open your shortlist</button>
    </div> : <div className="live-collection-grid">
      {collections.map((collection) => <article className="live-collection-card" key={collection.id}>
        <p className="live-eyebrow">{collection.listingIds.length} {collection.listingIds.length === 1 ? 'home' : 'homes'}</p>
        <h2>{collection.name}</h2>
        <a className="live-primary" href={`#/collections/${encodeURIComponent(collection.id)}`}
          onClick={(event) => { event.preventDefault(); navigate(`/collections/${encodeURIComponent(collection.id)}`); }}>
          Open {collection.name}
        </a>
        <details className="live-collection-rename">
          <summary>Rename collection</summary>
          <CollectionRenameForm collection={collection} collections={collections} renameCollection={renameCollection} />
        </details>
        <button type="button" className="live-text-button" onClick={() => {
          setFeedback(deleteCollection(collection.id) ? `Deleted ${collection.name} from this browser.` : 'This browser did not delete the collection.');
        }}>Delete {collection.name}</button>
      </article>)}
    </div>}
    <p className="live-footnote">A collection does not change the public listing, submit an offer, contact a seller, or guarantee availability. Open a collection to refresh its saved IDs against the public catalogue.</p>
  </main>;
}

function CollectionRenameForm({ collection, collections, renameCollection }: {
  collection: PropertyCollection;
  collections: PropertyCollection[];
  renameCollection: (id: string, name: string) => boolean;
}) {
  const [name, setName] = useState(collection.name);
  const [feedback, setFeedback] = useState('');

  const rename = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = collectionNameIssueText(validatePropertyCollectionName(name, collections, collection.id));
    if (message) {
      setFeedback(message);
      return;
    }
    setFeedback(renameCollection(collection.id, name) ? 'Collection renamed on this browser.' : 'This browser did not save the new name.');
  };

  return <form className="live-collection-rename-form" onSubmit={rename}>
    <label htmlFor={`rename-${collection.id}`}>New name
      <input id={`rename-${collection.id}`} value={name} maxLength={MAX_PROPERTY_COLLECTION_NAME_LENGTH}
        onChange={(event) => setName(event.target.value)} />
    </label>
    <button className="live-secondary" type="submit">Save name</button>
    {feedback && <p role="status">{feedback}</p>}
  </form>;
}

export function CollectionDetailView({ collection, removeListing, navigate }: {
  collection: PropertyCollection | null;
  removeListing: (collectionId: string, listingId: string) => boolean;
  navigate: (to: string) => void;
}) {
  const ids = collection?.listingIds ?? [];
  const { rows, state, retry } = useCatalogueLookups(ids);

  if (!collection) return <main className="live-main w live-collections">
    <h1>Collection not found</h1>
    <div className="live-state live-empty" role="status">
      <p>This private collection is not saved in this browser.</p>
      <button type="button" className="live-secondary" onClick={() => navigate('/collections')}>Back to collections</button>
    </div>
  </main>;

  return <main className="live-main w live-collection-detail">
    <button className="live-text-button" type="button" onClick={() => navigate('/collections')}>← All collections</button>
    <p className="live-eyebrow">Private collection · refreshed from the public catalogue</p>
    <h1>{collection.name}</h1>
    <p className="live-shortlist-intro">Only listing IDs are kept in this browser. Opening this collection sends those IDs in read-only lookups to Teyrano's public catalogue; the returned listing details are not stored in the collection.</p>
    {state === 'loading' && <p className="live-state" role="status">Refreshing collection homes from the public catalogue…</p>}
    {state === 'error' && loadFailure(retry)}
    {state === 'ready' && ids.length === 0 && <div className="live-state live-empty" role="status">
      <strong>This collection is empty.</strong>
      <p>Save homes to your shortlist, then add them to this collection from the shortlist page.</p>
      <button type="button" className="live-secondary" onClick={() => navigate('/shortlist')}>Open your shortlist</button>
    </div>}
    {rows.length > 0 && <div className="live-collection-home-list">
      {rows.some((row) => row.status === 'ready' && row.demo) && <SampleNotice />}
      {rows.map((row) => {
        if (row.status === 'loading' && !row.listing) return <article className="live-state" role="status" key={row.id}>Refreshing saved home {row.id}…</article>;
        if (row.status === 'error' && !row.listing) return <article className="live-state live-error" role="alert" key={row.id}>
          <strong>Could not refresh saved home {row.id}.</strong>
          <p>Its current listing and availability are unknown. The ID remains in this collection until you remove it.</p>
          <button type="button" className="live-secondary" onClick={() => retry(row.id)}>Retry this home</button>
          <button type="button" className="live-text-button" onClick={() => removeListing(collection.id, row.id)}>Remove from collection</button>
        </article>;
        if (!row.listing) return <article className="live-state live-empty live-collection-missing" key={row.id}>
          <strong>This saved ID is not in the current active catalogue.</strong>
          <p>The home may have been removed or the link may be out of date. That does not establish that it was sold.</p>
          <button type="button" className="live-secondary" onClick={() => removeListing(collection.id, row.id)}>Remove saved ID</button>
        </article>;
        const listing = row.listing;
        const price = getCataloguePricePresentation(listing);
        return <article className="live-card live-collection-home" key={row.id}>
          <div className="live-card-body">
            <p className="live-card-location">{listing.city}{listing.country_code ? ` · ${listing.country_code}` : ''}</p>
            <h2><a href={`#/home/${encodeURIComponent(listing.id)}`} onClick={(event) => {
              event.preventDefault();
              navigate(`/home/${encodeURIComponent(listing.id)}`);
            }}>{listing.title}</a></h2>
            <p className="live-shortlist-price"><span>{price.label}</span><strong>{price.amount}</strong></p>
            {price.showAllInEstimate && <p className="live-shortlist-price">
              <span>{listing.all_in.currency_mismatch ? 'Reference estimate · not converted' : 'All-in estimate'}</span>
              <strong>{formatCatalogueAmount(listing.all_in.total, listing.all_in.currency)}</strong>
            </p>}
            <p className="live-caveat">Catalogue snapshot: {formatCatalogueDate(row.snapshotAt) ?? 'time not supplied'}. A snapshot is not an availability guarantee.</p>
            {row.status === 'error' && <div className="live-error" role="alert">
              <p>The catalogue could not refresh this home. Showing its last successful snapshot; current availability is unknown.</p>
              <button type="button" className="live-secondary" onClick={() => retry(row.id)}>Retry this home</button>
            </div>}
            <button type="button" className="live-text-button" onClick={() => {
              removeListing(collection.id, row.id);
            }}>Remove from {collection.name}</button>
          </div>
        </article>;
      })}
    </div>}
    {ids.length > 0 && <button type="button" className="live-secondary live-collection-add-more" onClick={() => navigate('/shortlist')}>Add another saved home from your shortlist</button>}
    <p className="live-footnote">The collection itself stays in this browser. A read-only catalogue request uses its Teyrano listing IDs to refresh current details; no seller contact, offer, or sharing action is connected here.</p>
  </main>;
}

function compareCell(row: CatalogueLookup, render: (listing: PublicCatalogueCard) => string) {
  return row.listing ? render(row.listing) : 'Not in the current active catalogue';
}

type BuyerEstimateMetric = 'upfront' | 'monthly' | 'budget';
function sharedBuyerEstimateCell(row: CatalogueLookup, assumptions: BuyerAssumptions, metric: BuyerEstimateMetric) {
  if (!row.listing) return 'Not in the current active catalogue';
  const result = estimateListingWithSharedAssumptions(row.listing, assumptions);
  if (result.status === 'not-sale' && metric === 'budget') {
    const rental = compareRentalWithMonthlyBudget(row.listing, assumptions);
    if (rental.status === 'compared') return `${rental.difference >= 0 ? 'Within' : 'Above'} entered monthly budget by ${formatEstimateAmount(Math.abs(rental.difference), rental.currency)}`;
    if (rental.status === 'period-mismatch') return 'Choose monthly equivalent rent in Costs to compare with a monthly budget';
    if (rental.status === 'currency-missing') return 'Set the shared currency in Costs before comparing rent with a budget';
    if (rental.status === 'currency-mismatch') return `Not compared: budget currency ${rental.assumptionsCurrency}; listing currency ${rental.listingCurrency}. No conversion.`;
    if (rental.status === 'budget-missing') return 'No monthly budget entered';
    if (rental.status === 'frequency-unknown') return 'Cannot compare: rent period is missing or unrecognized';
    if (rental.status === 'incomplete') return 'Enter a valid monthly budget in Costs';
    return 'No rental budget comparison: transaction type not stated';
  }
  if (result.status === 'not-sale') return getCataloguePricePresentation(row.listing).kind === 'rental'
    ? 'Not applicable to a rental listing' : 'No sale estimate: transaction type not stated';
  if (result.status === 'currency-missing') return 'Set a shared currency and financing assumptions in Costs';
  if (result.status === 'currency-mismatch') return `Not calculated: assumptions use ${result.assumptionsCurrency}; listing uses ${result.listingCurrency}. No conversion.`;
  if (result.status === 'incomplete') return 'Complete valid shared assumptions in Costs';
  const { estimate } = result;
  if (metric === 'upfront') return formatEstimateAmount(estimate.downPayment + estimate.oneOffCosts, estimate.currency);
  if (metric === 'monthly') return formatEstimateAmount(estimate.monthlyHousingOutflow, estimate.currency);
  if (estimate.budgetDifference === null) return 'No monthly budget entered';
  return `${estimate.budgetDifference >= 0 ? 'Within' : 'Above'} entered budget by ${formatEstimateAmount(Math.abs(estimate.budgetDifference), estimate.currency)}`;
}

function rentComparisonCell(row: CatalogueLookup, assumptions: BuyerAssumptions) {
  if (!row.listing) return 'Not in the current active catalogue';
  const presentation = getCataloguePricePresentation(row.listing);
  if (presentation.kind !== 'rental') return presentation.kind === 'sale' ? 'Not applicable to a sale listing' : 'Transaction type not stated';
  const comparison = compareRentAmount(row.listing.price, row.listing.rent_frequency, assumptions.rentComparisonPeriod);
  if (!comparison) return `Not normalized: rent period is missing or unrecognized. Listed amount: ${presentation.amount}`;
  if (!comparison.annualized) return `${presentation.label}: ${presentation.amount}`;
  return `${formatCatalogueAmount(comparison.amount, row.listing.currency)} / ${rentPeriodLabel(comparison.period)} (simple annualized estimate)`;
}

export function CompareView({ ids, navigate }: { ids: string[]; navigate: (to: string) => void }) {
  const { rows, state, retry } = useCatalogueLookups(ids);
  const { assumptions } = useBuyerAssumptions();
  const hasFinancingInputs = !!assumptions.currency.trim()
    && !!assumptions.downPaymentPercent.trim()
    && !!assumptions.annualInterestPercent.trim()
    && !!assumptions.loanTermYears.trim();
  if (ids.length < 2) {
    return <main className="live-main w live-compare-page">
      <h1>Compare homes</h1>
      <div className="live-state live-empty" role="status"><strong>Select at least two saved homes.</strong><p>You can compare up to {MAX_COMPARE_ITEMS} homes at a time.</p><button type="button" className="live-secondary" onClick={() => navigate('/shortlist')}>Back to shortlist</button></div>
    </main>;
  }
  return <main className="live-main w live-compare-page">
    <button className="live-text-button" type="button" onClick={() => navigate('/shortlist')}>← Back to shortlist</button>
    <p className="live-eyebrow">Public catalogue comparison</p>
    <h1>Compare homes</h1>
    <p className="live-shortlist-intro">Each home is refreshed by public listing ID. Prices keep their listed currencies; no currency conversion, purchase eligibility, or availability ranking is inferred.</p>
    <section className="live-shared-assumptions" aria-label="Shared buyer assumptions">
      <div>
        <h2>Shared buyer assumptions</h2>
        <p>{hasFinancingInputs
          ? `Currency ${assumptions.currency.trim().toUpperCase()} · down payment ${assumptions.downPaymentPercent}% · annual interest ${assumptions.annualInterestPercent}% · loan term ${assumptions.loanTermYears} years`
          : 'Financing assumptions are not fully set. Add a currency, down payment, interest rate, and loan term to compare buyer-entered estimates.'}</p>
        <p>Entered costs and budgets are applied only when the listing currency matches. Cross-currency estimates are withheld; no FX conversion is used. Rent comparison: {assumptions.rentComparisonPeriod === 'as-listed' ? 'as listed (different periods are not directly comparable)' : `${rentPeriodLabel(assumptions.rentComparisonPeriod)} equivalent using the disclosed simple annualization`}. These are estimates, not a lending or eligibility decision.</p>
      </div>
      <button className="live-secondary" type="button" onClick={() => navigate('/costs')}>Change shared assumptions</button>
    </section>
    {state === 'loading' && <p className="live-state" role="status">Refreshing homes for comparison…</p>}
    {state === 'error' && loadFailure(retry)}
    {state === 'ready' && rows.some((row) => row.demo) && <SampleNotice />}
    {state === 'ready' && <div className="live-compare-scroll" tabIndex={0} aria-label="Scrollable home comparison">
      <table className="live-compare-table">
        <caption>Catalogue snapshot comparison; not an availability guarantee. Recorded checks are not independent verification.</caption>
        <thead><tr>
          <th scope="col">Home detail</th>
          {rows.map((row) => <th scope="col" key={row.id}>
            {row.listing ? <><strong>{row.listing.title}</strong><span>{row.listing.city}{row.listing.country_code ? ` · ${row.listing.country_code}` : ''}</span><span>Snapshot: {formatCatalogueDate(row.snapshotAt) ?? 'time not supplied'}</span></> : <><strong>Not in active catalogue</strong><span>Saved ID: {row.id}</span></>}
          </th>)}
        </tr></thead>
        <tbody>
          <tr><th scope="row">Price as listed</th>{rows.map((row) => <td key={row.id}>{compareCell(row, (item) => getCataloguePricePresentation(item).amount)}</td>)}</tr>
          <tr><th scope="row">All-in cost estimate</th>{rows.map((row) => <td key={row.id}>{compareCell(row, (item) => {
            const pricePresentation = getCataloguePricePresentation(item);
            if (!pricePresentation.showAllInEstimate) return pricePresentation.kind === 'rental' ? 'Not applicable to rental listing' : 'No sale estimate available';
            return `${item.all_in.currency_mismatch ? 'Reference estimate · not converted: ' : ''}${formatCatalogueAmount(item.all_in.total, item.all_in.currency)}`;
          })}</td>)}</tr>
          <tr><th scope="row">Buyer-entered upfront cash estimate</th>{rows.map((row) => <td key={row.id}>{sharedBuyerEstimateCell(row, assumptions, 'upfront')}</td>)}</tr>
          <tr><th scope="row">Buyer-entered monthly housing outflow estimate</th>{rows.map((row) => <td key={row.id}>{sharedBuyerEstimateCell(row, assumptions, 'monthly')}</td>)}</tr>
          <tr><th scope="row">Compared with entered monthly budget</th>{rows.map((row) => <td key={row.id}>{sharedBuyerEstimateCell(row, assumptions, 'budget')}</td>)}</tr>
          <tr><th scope="row">Rental price at selected period</th>{rows.map((row) => <td key={row.id}>{rentComparisonCell(row, assumptions)}</td>)}</tr>
          <tr><th scope="row">Property type</th>{rows.map((row) => <td key={row.id}>{compareCell(row, (item) => item.property_type ?? 'Not stated')}</td>)}</tr>
          <tr><th scope="row">Bedrooms / bathrooms</th>{rows.map((row) => <td key={row.id}>{compareCell(row, (item) => `${item.bedrooms ?? 'Not stated'} / ${item.bathrooms ?? 'Not stated'}`)}</td>)}</tr>
          <tr><th scope="row">Carpet area</th>{rows.map((row) => <td key={row.id}>{compareCell(row, (item) => item.carpet_area_sqft === null ? 'Not stated' : `${item.carpet_area_sqft.toLocaleString('en-US')} sq ft`)}</td>)}</tr>
          <tr><th scope="row">Check results on file</th>{rows.map((row) => <td key={row.id}>{compareCell(row, (item) => `${item.checks_passed} of ${item.checks_total} results marked passed; ${item.checks_filed} filed`)}</td>)}</tr>
          <tr><th scope="row">Price per sq ft</th>{rows.map((row) => <td key={row.id}>{compareCell(row, (item) => item.price_per_sqft === null ? 'Not stated' : `${formatCatalogueAmount(item.price_per_sqft, item.currency)} / sq ft`)}</td>)}</tr>
        </tbody>
      </table>
    </div>}
    {state === 'ready' && <p className="live-footnote">A result missing from the catalogue may have been removed or the saved link may be outdated; that alone does not establish that a home was sold.</p>}
  </main>;
}

export function compareIdsFromQuery(query: URLSearchParams): string[] {
  return normalizeShortlistIds(query.getAll('id')).slice(0, MAX_COMPARE_ITEMS);
}

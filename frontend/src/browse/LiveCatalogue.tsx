import { useEffect, useState } from 'react';
import { useHashRoute } from './router';
import { AuthorizedBrowse } from './AuthorizedBrowse';
import { BuyerAssumptionsProvider } from './BuyerAssumptionsContext';
import { PropertyBrief } from './PropertyBrief';
import {
  formatCatalogueAmount,
  resolveCatalogueAssetUrl,
  PublicCatalogueRequestError,
  searchPublicCatalogue,
  type PublicCatalogueCard,
} from './publicCatalogue';
import { CollectionDetailView, CollectionsView, CompareView, ShortlistView, compareIdsFromQuery, useDeviceBuyerPlan, useDevicePropertyCollections, useDeviceShortlist } from './ShortlistView';
import { CostEstimator } from './CostEstimatorView';
import { TransparencyConsole } from './TransparencyConsole';
import './transparencyConsole.css';
import { getCataloguePricePresentation } from './listingPrice';
import { BuyerToolsHub } from './BuyerToolsHub';

type LoadState = 'loading' | 'ready' | 'error';
type RequestFailure = { status: number; retryAt: number | null };

function requestFailure(error: unknown): RequestFailure | null {
  if (!(error instanceof PublicCatalogueRequestError)) return null;
  return {
    status: error.status,
    retryAt: error.retryAfterMs === null ? null : performance.now() + error.retryAfterMs,
  };
}

function useRetryCooldown(retryAt: number | null): { secondsRemaining: number; canRetry: boolean } {
  const [expiredAt, setExpiredAt] = useState<number | null>(null);
  useEffect(() => {
    if (retryAt === null) {
      setExpiredAt(null);
      return;
    }
    setExpiredAt(null);
    const remaining = retryAt - performance.now();
    if (remaining <= 0) {
      setExpiredAt(retryAt);
      return;
    }
    const timer = window.setTimeout(() => setExpiredAt(retryAt), remaining);
    return () => window.clearTimeout(timer);
  }, [retryAt]);

  const secondsRemaining = retryAt === null || expiredAt === retryAt
    ? 0
    : Math.ceil(Math.max(0, retryAt - performance.now()) / 1000);
  return { secondsRemaining, canRetry: retryAt === null || secondsRemaining === 0 || expiredAt === retryAt };
}

function waitDescription(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const parts = [];
  if (minutes) parts.push(`${minutes} minute${minutes === 1 ? '' : 's'}`);
  if (rest || !minutes) parts.push(`${rest || seconds} second${(rest || seconds) === 1 ? '' : 's'}`);
  return parts.join(' and ');
}

function LiveHeader({ navigate, savedCount, collectionsCount }: { navigate: (to: string) => void; savedCount: number; collectionsCount: number }) {
  return (
    <header className="live-header">
      <div className="w live-header-inner">
        <a className="live-logo" href="#/" onClick={(event) => { event.preventDefault(); navigate('/'); }}>
          <span aria-hidden="true" className="live-logo-mark">T</span>Teyrano
        </a>
        <nav aria-label="Primary navigation" className="live-nav">
          <a href="#/" onClick={(event) => { event.preventDefault(); navigate('/'); }}>Explore</a>
          <a href="/map.html">Market map</a>
          <a href="#/shortlist" onClick={(event) => { event.preventDefault(); navigate('/shortlist'); }}>Saved homes{savedCount ? ` (${savedCount})` : ''}</a>
          <a href="#/collections" onClick={(event) => { event.preventDefault(); navigate('/collections'); }}>Collections{collectionsCount ? ` (${collectionsCount})` : ''}</a>
          <a href="#/costs" onClick={(event) => { event.preventDefault(); navigate('/costs'); }}>Cost calculator</a>
        </nav>
      </div>
    </header>
  );
}

function SampleNotice() {
  return (
    <div className="live-sample-notice" role="note">
      Sample inventory is marked as a demonstration snapshot. It is not a live listing feed.
    </div>
  );
}

function LiveRequestError({ kind, failure, secondsRemaining, canRetry, onRetry }: {
  kind: 'catalogue' | 'listing';
  failure: RequestFailure | null;
  secondsRemaining: number;
  canRetry: boolean;
  onRetry: () => void;
}) {
  const rateLimited = failure?.status === 429;
  const retryAt = rateLimited ? failure.retryAt : null;
  return (
    <div className="live-state live-error" role="alert">
      <strong>{rateLimited ? 'Too many requests. Please try again later.' : kind === 'catalogue' ? 'The catalogue could not be reached.' : 'The listing could not be reached.'}</strong>
      <p>{rateLimited
        ? `The service is receiving requests too quickly. No sample ${kind === 'catalogue' ? 'homes are' : 'listing is'} substituted.`
        : kind === 'catalogue' ? 'No sample homes are substituted when the service is unavailable.' : 'No sample listing is substituted.'}</p>
      {rateLimited && (retryAt === null
        ? <p role="status">The service did not provide a retry time. Wait a moment, then try again.</p>
        : <p role="status">{secondsRemaining > 0
          ? `The service asked you to wait ${waitDescription(secondsRemaining)} before retrying.`
          : 'The requested wait has passed. You can try again now.'}</p>)}
      <button type="button" className="live-secondary" disabled={rateLimited && !canRetry} onClick={onRetry}>Try again</button>
    </div>
  );
}

function LiveDetail({ id, navigate, isSaved, toggleShortlist }: {
  id: string;
  navigate: (to: string) => void;
  isSaved: boolean;
  toggleShortlist: (id: string) => void;
}) {
  const [state, setState] = useState<LoadState>('loading');
  const [listing, setListing] = useState<PublicCatalogueCard | null>(null);
  const [demo, setDemo] = useState(false);
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [failure, setFailure] = useState<RequestFailure | null>(null);
  const [retry, setRetry] = useState(0);
  const retryAt = failure?.status === 429 ? failure.retryAt : null;
  const cooldown = useRetryCooldown(retryAt);
  const pricePresentation = listing ? getCataloguePricePresentation(listing) : null;
  useEffect(() => {
    const controller = new AbortController();
    setState('loading');
    setFailure(null);
    searchPublicCatalogue({ listing_id: id, page: 1, page_size: 1 }, controller.signal)
      .then((response) => {
        setListing(response.results[0] ?? null);
        setDemo(response.demo);
        setSnapshotAt(response.snapshot_at);
        setState('ready');
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setFailure(requestFailure(error));
        setState('error');
      });
    return () => controller.abort();
  }, [id, retry]);

  return <main className="live-main w live-detail">
    <button className="live-text-button" type="button" onClick={() => navigate('/')}>← Back to catalogue</button>
    {(state !== 'ready' || !listing) && <h1>Listing details</h1>}
    {state === 'loading' && <p className="live-state" role="status">Loading listing…</p>}
    {state === 'error' && <LiveRequestError kind="listing" failure={failure} secondsRemaining={cooldown.secondsRemaining}
      canRetry={cooldown.canRetry} onRetry={() => setRetry((value) => value + 1)} />}
    {state === 'ready' && !listing && <div className="live-state live-empty" role="status"><strong>This home is not in the active catalogue.</strong><p>It may have been removed or the link may be out of date.</p></div>}
    {state === 'ready' && listing && pricePresentation && <>
      {demo && <SampleNotice />}
      <p className="live-eyebrow">{listing.city}{listing.country_code ? ` · ${listing.country_code}` : ''} · {demo ? 'sample snapshot' : 'active listing'}</p>
      <h1>{listing.title}</h1>
      {listing.photo_url && <figure className="live-detail-photo">
        <img src={resolveCatalogueAssetUrl(listing.photo_url)} alt={`${listing.title} listing photo`} decoding="async" />
        <figcaption>Display-adjusted preview · source photo retained unchanged by the listing owner.</figcaption>
      </figure>}
      <button className="live-secondary" type="button" aria-pressed={isSaved}
        aria-label={isSaved ? `Remove ${listing.title} from shortlist` : `Save ${listing.title} to shortlist`}
        onClick={() => toggleShortlist(listing.id)}>{isSaved ? 'Remove' : 'Save'}</button>
      <div className="live-detail-grid">
        <PropertyBrief listing={listing} snapshotAt={snapshotAt} />
        <aside className="live-panel live-price-panel">
          <h2>{pricePresentation.kind === 'sale' ? 'Cost estimate' : pricePresentation.kind === 'rental' ? 'Rental price' : 'Listing price'}</h2>
          <p className="live-price-label">{pricePresentation.label} · {listing.currency}</p>
          <strong>{pricePresentation.amount}</strong>
          {pricePresentation.kind === 'sale' && !pricePresentation.showAllInEstimate &&
            <p className="live-caveat">We don't have verified acquisition-cost rules for this market yet.</p>}
          {pricePresentation.showAllInEstimate && <>
            <p className="live-price-label">{listing.all_in.currency_mismatch ? 'Reference estimate · currency mismatch' : 'All-in estimate'}</p>
            <strong>{formatCatalogueAmount(listing.all_in.total, listing.all_in.currency)}</strong>
            {listing.all_in.currency_mismatch && <p className="live-caveat">Not converted: the listing is priced in {listing.currency}; the estimate uses {listing.all_in.currency}.</p>}
            <ul className="live-cost-list">{listing.all_in.lines.map((line) => <li key={line.key}><span>{line.label}</span><span>{formatCatalogueAmount(line.amount, listing.all_in.currency)}</span></li>)}</ul>
            <p className="live-caveat">Estimate based on reference rates, not a quote. Verify rules before paying.</p>
            <details><summary>Estimate sources and assumptions</summary><ul>{listing.all_in.provenance.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul></details>
            <button className="live-primary live-estimator-link" type="button"
              onClick={() => navigate(`/costs?price=${encodeURIComponent(String(listing.price))}&currency=${encodeURIComponent(listing.currency)}`)}>
              Use list price in cost estimator
            </button>
          </>}
        </aside>
      </div>
      <section className="live-panel live-next-steps" aria-labelledby="live-next-steps-heading">
        <h2 id="live-next-steps-heading">Next steps</h2>
        <div className="live-card-actions">
          <a className="live-secondary" href={`/app.html?listing=${encodeURIComponent(id)}&form=viewing#/listing-requests`}>Request viewing</a>
          <a className="live-secondary" href={`/app.html?listing=${encodeURIComponent(id)}&form=report#/listing-requests`}>Report listing</a>
        </div>
        <p>{pricePresentation.showAllInEstimate
          ? "Save this home, then add another catalogue home and select both in Saved homes to compare. The cost estimator can use this listing's price and currency; every figure remains an estimate."
          : pricePresentation.kind === 'rental'
            ? 'Save this home, then add another catalogue home and select both in Saved homes to compare. A rent period is shown only when the listing states one.'
            : pricePresentation.kind === 'sale'
              ? 'You can compare the listed prices. Acquisition-cost rules are unavailable for this market.'
              : 'Save this home, then add another catalogue home and select both in Saved homes to compare. The transaction type is not stated, so no sale estimate is shown.'}</p>
        <div className="live-next-step-actions">
          <button className="live-secondary" type="button" onClick={() => navigate('/shortlist')}>Open saved homes to compare homes</button>
        </div>
      </section>
      <p className="live-footnote">Passport eligibility has not been assessed. Viewing requests and private listing reports are available from catalogue cards after sign-in. Direct seller messaging, offer submission and payments are not connected here.</p>
    </>}
  </main>;
}

function decodeListingId(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    // Keep a malformed escape literal: an exact lookup can safely return no match.
    return value;
  }
}

function LiveNotFound({ path, navigate }: { path: string; navigate: (to: string) => void }) {
  return <main className="live-main w live-state live-empty">
    <h1>Page not found</h1>
    <p>There is no buyer page at “{path}”. The catalogue is still available.</p>
    <a className="live-primary" href="#/" onClick={(event) => { event.preventDefault(); navigate('/'); }}>Explore homes</a>
  </main>;
}

function LiveRoutes() {
  const { path, navigate } = useHashRoute();
  const shortlist = useDeviceShortlist();
  const collections = useDevicePropertyCollections();
  const buyerPlan = useDeviceBuyerPlan(shortlist.ids);
  const toggleShortlist = (id: string) => {
    const wasSaved = shortlist.isSaved(id);
    if (!shortlist.toggle(id)) return;
    if (wasSaved) buyerPlan.removeListing(id);
  };
  const qIndex = path.indexOf('?');
  const route = qIndex < 0 ? path : path.slice(0, qIndex);
  const query = new URLSearchParams(qIndex < 0 ? '' : path.slice(qIndex + 1));
  const segments = route.split('/').filter(Boolean);
  const isCatalogueRoute = segments.length === 0 || (segments[0] === 'search' && segments.length === 1);
  useEffect(() => { window.scrollTo(0, 0); }, [route]);
  const page = segments[0] === 'console' && segments.length === 1
    ? <TransparencyConsole />
    : segments[0] === 'costs' && segments.length === 1
    ? <CostEstimator key={`${query.get('price') ?? ''}:${query.get('currency') ?? ''}`} initialPrice={query.get('price')} initialCurrency={query.get('currency')} />
    : segments[0] === 'shortlist' && segments.length === 1
    ? <ShortlistView ids={shortlist.ids} toggle={toggleShortlist} navigate={navigate} collections={collections.collections}
      addToCollection={(collectionId: string, listingId: string) => collections.setListing(collectionId, listingId, true)} buyerPlan={buyerPlan.plan}
      moveRanked={buyerPlan.move} saveOffer={buyerPlan.saveOffer} clearOffer={buyerPlan.clearOffer} />
    : segments[0] === 'collections' && segments.length === 1
      ? <CollectionsView collections={collections.collections} createCollection={collections.create} renameCollection={collections.rename}
        deleteCollection={collections.remove} navigate={navigate} />
      : segments[0] === 'collections' && segments.length === 2 && segments[1]
        ? <CollectionDetailView collection={collections.collections.find((collection: { id: string }) => collection.id === decodeListingId(segments[1] ?? '')) ?? null}
          removeListing={(collectionId: string, listingId: string) => collections.setListing(collectionId, listingId, false)} navigate={navigate} />
    : segments[0] === 'compare' && segments.length === 1
      ? <CompareView ids={compareIdsFromQuery(query)} navigate={navigate} />
      : segments[0] === 'home' && segments.length === 2 && segments[1]
        ? <LiveDetail id={decodeListingId(segments[1])} navigate={navigate}
          isSaved={shortlist.isSaved(decodeListingId(segments[1]))} toggleShortlist={toggleShortlist} />
        : segments.length === 0 || (segments[0] === 'search' && segments.length === 1)
          ? <AuthorizedBrowse query={query} navigate={navigate} shortlistIds={shortlist.ids} toggleShortlist={toggleShortlist} />
          : <LiveNotFound path={route} navigate={navigate} />;
  return <div className="buyer live-buyer">
    <LiveHeader navigate={navigate} savedCount={shortlist.ids.length} collectionsCount={collections.collections.length} />
    {shortlist.error && <p className="live-storage-error" role="alert">{shortlist.error}</p>}
    {collections.error && <p className="live-storage-error" role="alert">{collections.error}</p>}
    {buyerPlan.error && <p className="live-storage-error" role="alert">{buyerPlan.error}</p>}
    {isCatalogueRoute && <BuyerToolsHub navigate={navigate} savedCount={shortlist.ids.length} collectionsCount={collections.collections.length} />}
    {page}
  </div>;
}

export function LiveCatalogueApp() {
  return <BuyerAssumptionsProvider><LiveRoutes /></BuyerAssumptionsProvider>;
}

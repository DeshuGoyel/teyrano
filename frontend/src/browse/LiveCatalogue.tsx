import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useHashRoute } from './store';
import { BuyerAssumptionsProvider } from './BuyerAssumptionsContext';
import { PropertyBrief } from './PropertyBrief';
import {
  formatCatalogueAmount,
  formatCatalogueDate,
  resolveCatalogueAssetUrl,
  PublicCatalogueRequestError,
  searchPublicCatalogue,
  type PublicCatalogueCard,
  type PublicCatalogueSearchResponse,
} from './publicCatalogue';
import { CollectionDetailView, CollectionsView, CompareView, ShortlistView, compareIdsFromQuery, useDeviceBuyerPlan, useDevicePropertyCollections, useDeviceShortlist } from './Shortlist';
import { CostEstimator } from './CostEstimator';
import { COUNTRY_OPTIONS, PLACE_DATA_SOURCE, loadCityOptions, type CityOption } from './placeOptions';
import { getCataloguePricePresentation } from './listingPrice';

type SearchForm = { search: string; city: string; country_code: string; bedrooms: string; sort_by: 'newest' | 'checks' };
type LoadState = 'loading' | 'ready' | 'error';
type RequestFailure = { status: number; retryAt: number | null };
const PAGE_SIZE = 12;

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

function paramsFor(form: SearchForm, page: number) {
  return {
    search: form.search.trim() || undefined,
    city: form.city.trim() || undefined,
    country_code: form.country_code.trim().toUpperCase() || undefined,
    bedrooms: form.bedrooms ? Number(form.bedrooms) : undefined,
    sort_by: form.sort_by,
    page,
    page_size: PAGE_SIZE,
  } as const;
}

function readForm(params: URLSearchParams): SearchForm {
  const sort = params.get('sort_by');
  const bedroomValue = params.get('bedrooms') ?? '';
  const countryCode = params.get('country_code') ?? '';
  return {
    search: params.get('search') ?? '',
    city: params.get('city') ?? '',
    country_code: /^[A-Za-z]{2,3}$/.test(countryCode) ? countryCode.toUpperCase() : '',
    bedrooms: /^\d+$/.test(bedroomValue) ? bedroomValue : '',
    sort_by: sort === 'checks' ? 'checks' : 'newest',
  };
}

function routeQuery(form: SearchForm, page: number): string {
  const params = new URLSearchParams();
  if (form.search.trim()) params.set('search', form.search.trim());
  if (form.city.trim()) params.set('city', form.city.trim());
  if (form.country_code.trim()) params.set('country_code', form.country_code.trim().toUpperCase());
  if (form.bedrooms) params.set('bedrooms', form.bedrooms);
  if (form.sort_by !== 'newest') params.set('sort_by', form.sort_by);
  if (page > 1) params.set('page', String(page));
  return params.toString();
}

function formatSnapshot(value: string): string {
  return formatCatalogueDate(value) ?? 'time not supplied';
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
          <a href="#/shortlist" onClick={(event) => { event.preventDefault(); navigate('/shortlist'); }}>Shortlist{savedCount ? ` (${savedCount})` : ''}</a>
          <a href="#/collections" onClick={(event) => { event.preventDefault(); navigate('/collections'); }}>Collections{collectionsCount ? ` (${collectionsCount})` : ''}</a>
          <a href="#/costs" onClick={(event) => { event.preventDefault(); navigate('/costs'); }}>Costs</a>
          <a href="/browse.html?preview=sample#">Sample design preview</a>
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

function CatalogueCardView({ listing, demo, navigate, isSaved, toggleShortlist }: {
  listing: PublicCatalogueCard;
  demo: boolean;
  navigate: (to: string) => void;
  isSaved: boolean;
  toggleShortlist: (id: string) => void;
}) {
  const passed = listing.checks.filter((check) => check.filed && check.passed).length;
  const pricePresentation = getCataloguePricePresentation(listing);
  const estimate = listing.all_in;
  const listedDate = formatCatalogueDate(listing.listed_on);
  return (
    <article className="live-card">
      <a className="live-card-link" href={`#/home/${encodeURIComponent(listing.id)}`}
        onClick={(event) => { event.preventDefault(); navigate(`/home/${encodeURIComponent(listing.id)}`); }}>
        {listing.photo_url ? (
          <img className="live-photo-image" src={resolveCatalogueAssetUrl(listing.photo_url)} alt={`${listing.title} listing photo`} loading="lazy" decoding="async" />
        ) : (
          <div className="live-photo-placeholder" aria-label="No listing photo was supplied in the public catalogue" role="img">
            <span>Listing photo not provided</span>
          </div>
        )}
        <div className="live-card-body">
          <div className="live-card-topline">
            <span className="live-proof-count">{passed}/{listing.checks_total} results marked passed</span>
            {demo && <span className="live-sample-chip">SAMPLE</span>}
          </div>
          <h2>{listing.title}</h2>
          <p className="live-card-location">{listing.city}{listing.country_code ? ` · ${listing.country_code}` : ''}</p>
          <p className="live-card-facts">
            {listing.bedrooms === null ? 'Bedrooms not stated' : `${listing.bedrooms} bed`}
            {listing.bathrooms === null ? '' : ` · ${listing.bathrooms} bath`}
            {listing.carpet_area_sqft === null ? '' : ` · ${listing.carpet_area_sqft.toLocaleString('en-US')} sq ft`}
          </p>
          <div className="live-price-block">
            <span className="live-price-label">{pricePresentation.label}</span>
            <strong>{pricePresentation.amount}</strong>
          </div>
          {pricePresentation.showAllInEstimate && <>
            <div className="live-estimate-block">
              <span className="live-price-label">{estimate.currency_mismatch ? 'Reference estimate · currency mismatch' : 'All-in estimate'}</span>
              <strong>{formatCatalogueAmount(estimate.total, estimate.currency)}</strong>
              {estimate.currency_mismatch && <span className="live-caveat">Not converted: listing currency is {listing.currency}.</span>}
            </div>
            <p className="live-caveat">Costs are estimates, not quotes.</p>
          </>}
          <p className="live-caveat">Passport eligibility is not assessed here.</p>
          {listedDate && <p className="live-date">Listed {listedDate}</p>}
        </div>
      </a>
      <div className="live-card-actions">
        <button type="button" className="live-secondary" aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${listing.title} from shortlist` : `Save ${listing.title} to shortlist`}
          onClick={() => toggleShortlist(listing.id)}>{isSaved ? 'Remove' : 'Save'}</button>
      </div>
    </article>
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

function LiveSearch({ query, navigate, shortlistIds, toggleShortlist }: {
  query: URLSearchParams;
  navigate: (to: string) => void;
  shortlistIds: string[];
  toggleShortlist: (id: string) => void;
}) {
  const queryKey = query.toString();
  const pageValue = Number(query.get('page') ?? 1);
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const formFromUrl = useMemo(() => readForm(new URLSearchParams(queryKey)), [queryKey]);
  const selectedCountry = COUNTRY_OPTIONS.find((country) => country.code === formFromUrl.country_code);
  const [form, setForm] = useState<SearchForm>(formFromUrl);
  const selectedFilterCountry = COUNTRY_OPTIONS.find((country) => country.code === form.country_code);
  const [state, setState] = useState<LoadState>('loading');
  const [data, setData] = useState<PublicCatalogueSearchResponse | null>(null);
  const [failure, setFailure] = useState<RequestFailure | null>(null);
  const [retry, setRetry] = useState(0);
  const [cityOptions, setCityOptions] = useState<CityOption[]>([]);
  const [cityOptionsState, setCityOptionsState] = useState<'idle' | 'loading' | 'ready' | 'empty' | 'error'>('idle');
  const retryAt = failure?.status === 429 ? failure.retryAt : null;
  const cooldown = useRetryCooldown(retryAt);
  const citySuggestions = useMemo(() => {
    const queryText = form.city.trim().toLocaleLowerCase();
    const matching = queryText
      ? cityOptions.filter((city) => city.name.toLocaleLowerCase().includes(queryText))
      : cityOptions;
    return matching.slice(0, 100);
  }, [cityOptions, form.city]);

  useEffect(() => setForm(formFromUrl), [formFromUrl]);
  useEffect(() => {
    const code = form.country_code.trim().toUpperCase();
    if (!code) {
      setCityOptions([]);
      setCityOptionsState('idle');
      return;
    }
    let current = true;
    setCityOptions([]);
    setCityOptionsState('loading');
    loadCityOptions(code)
      .then((options) => {
        if (!current) return;
        setCityOptions(options);
        setCityOptionsState(options.length ? 'ready' : 'empty');
      })
      .catch(() => {
        if (!current) return;
        setCityOptions([]);
        setCityOptionsState('error');
      });
    return () => { current = false; };
  }, [form.country_code]);
  useEffect(() => {
    const controller = new AbortController();
    setState('loading');
    setFailure(null);
    searchPublicCatalogue(paramsFor(formFromUrl, page), controller.signal)
      .then((response) => { setData(response); setState('ready'); })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setFailure(requestFailure(error));
        setState('error');
      });
    return () => controller.abort();
  }, [formFromUrl, page, retry]);

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const queryString = routeQuery(form, 1);
    navigate(queryString ? `/search?${queryString}` : '/');
  };
  const goToPage = (nextPage: number) => {
    const queryString = routeQuery(formFromUrl, nextPage);
    navigate(queryString ? `/search?${queryString}` : '/');
  };
  const clear = () => {
    setForm({ search: '', city: '', country_code: '', bedrooms: '', sort_by: 'newest' });
    navigate('/');
  };

  return (
    <main className="live-main w">
      <section className="live-intro">
        <p className="live-eyebrow">Public catalogue · active listings only</p>
        <h1>Explore homes with recorded costs and checks</h1>
        <p>See the listing price, sale cost estimates where applicable, and what check results have been filed. A recorded result is not an independent verification.</p>
      </section>
      <form className="live-search-form" onSubmit={apply}>
        <label>Search title or city<input value={form.search} onChange={(event) => setForm({ ...form, search: event.target.value })} maxLength={120} /></label>
        <label htmlFor="live-country-filter">Country or region<select id="live-country-filter" value={form.country_code}
          onChange={(event) => setForm({ ...form, country_code: event.target.value, city: '' })}>
          <option value="">Any country or region</option>
          {COUNTRY_OPTIONS.map((country) => <option key={country.code} value={country.code}>{country.name} ({country.code})</option>)}
        </select></label>
        <label htmlFor="live-city-filter">City<input id="live-city-filter" value={form.city}
          onChange={(event) => setForm({ ...form, city: event.target.value })} maxLength={80}
          list="live-city-options" autoComplete="off" placeholder={form.country_code ? 'Type or choose a city' : 'Choose a country for suggestions'}
          aria-describedby="live-city-filter-help" />
          <datalist id="live-city-options">
            {citySuggestions.map((city) => <option key={city.name} value={city.name} />)}
          </datalist>
        </label>
        <label>Minimum bedrooms<select value={form.bedrooms} onChange={(event) => setForm({ ...form, bedrooms: event.target.value })}>
          <option value="">Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option>
        </select></label>
        <label>Sort by<select value={form.sort_by} onChange={(event) => setForm({ ...form, sort_by: event.target.value as SearchForm['sort_by'] })}>
          <option value="newest">Recently listed</option><option value="checks">Most passed results</option>
        </select></label>
        <button className="live-primary" type="submit">Search homes</button>
      </form>
      <p className="live-filter-note" id="live-city-filter-help">
        Country options and major-city suggestions use GeoNames <a href={PLACE_DATA_SOURCE.country_data_url}>countryInfo</a>
        and <a href={PLACE_DATA_SOURCE.city_data_url}>cities15000</a> data (population over 15,000 or capitals; snapshot {PLACE_DATA_SOURCE.snapshot_date}; <a href={PLACE_DATA_SOURCE.license_url}>CC BY 4.0</a>).
        These geographic options do not indicate Teyrano inventory or service support; only active homes returned by the catalogue appear below.
        {' '}{form.country_code && cityOptionsState === 'loading' && <span role="status">Loading city suggestions…</span>}
        {form.country_code && cityOptionsState === 'ready' && <span role="status">{cityOptions.length.toLocaleString()} major-city names loaded for {selectedFilterCountry?.name ?? form.country_code}; up to 100 suggestions are shown at a time, so type to narrow or enter any city.</span>}
        {form.country_code && cityOptionsState === 'empty' && <span role="status">No major-city names are listed for this country in the selected source; you can still type a city.</span>}
        {form.country_code && cityOptionsState === 'error' && <span role="status">City suggestions could not be loaded; you can still type a city.</span>}
        {!form.country_code && <span>Select a country for its city suggestions; you can type any city name.</span>}
      </p>

      {state === 'loading' && <p className="live-state" role="status">Loading active homes…</p>}
      {state === 'error' && (
        <LiveRequestError kind="catalogue" failure={failure} secondsRemaining={cooldown.secondsRemaining}
          canRetry={cooldown.canRetry} onRetry={() => setRetry((value) => value + 1)} />
      )}
      {state === 'ready' && data && (
        <>
          {data.demo && <SampleNotice />}
          <div className="live-results-heading">
            <div><h2>{data.total} {data.total === 1 ? 'active home' : 'active homes'}</h2>
              <p>{data.note} Catalogue snapshot: {formatSnapshot(data.snapshot_at)}.{formFromUrl.country_code ? ` Country/region: ${selectedCountry?.name ?? formFromUrl.country_code} (${formFromUrl.country_code}).` : ''}</p></div>
            {(form.search || form.city || form.country_code || form.bedrooms) && <button type="button" className="live-text-button" onClick={clear}>Clear filters</button>}
          </div>
          {data.results.length === 0 ? (
            <div className="live-state live-empty" role="status">
              <strong>{data.total === 0 ? 'No active homes match these filters yet.' : 'No homes on this page.'}</strong>
              <p>This is a catalogue result, not a claim that a market is unavailable. Try a broader search or clear the filters.</p>
              <button type="button" className="live-secondary" onClick={clear}>Clear filters</button>
            </div>
          ) : (
            <div className="live-grid">
              {data.results.map((listing) => <CatalogueCardView key={listing.id} listing={listing} demo={data.demo} navigate={navigate}
                isSaved={shortlistIds.includes(listing.id)} toggleShortlist={toggleShortlist} />)}
            </div>
          )}
          {data.total > 0 && <nav className="live-pagination" aria-label="Catalogue pages">
            <button className="live-secondary" type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>Previous page</button>
            <span>Page {page} · {data.total} matching homes</span>
            <button className="live-secondary" type="button" disabled={!data.has_more} onClick={() => goToPage(page + 1)}>Next page</button>
          </nav>}
        </>
      )}
      <footer className="live-footnote">Exact home locations are not shown. Listing facts and check entries come from the application ledger; legal eligibility and third-party verification are not provided by this page.</footer>
    </main>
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
        <p>{pricePresentation.showAllInEstimate
          ? "Save this home to your browser shortlist, then add another catalogue home and select both to compare. The cost estimator can use this listing's price and currency; every figure remains an estimate."
          : pricePresentation.kind === 'rental'
            ? 'Save this home to your browser shortlist, then add another catalogue home and select both to compare. A rent period is shown only when the listing states one.'
            : 'Save this home to your browser shortlist, then add another catalogue home and select both to compare. The transaction type is not stated, so no sale estimate is shown.'}</p>
        <div className="live-next-step-actions">
          <button className="live-secondary" type="button" onClick={() => navigate('/shortlist')}>Open shortlist to compare homes</button>
        </div>
      </section>
      <p className="live-footnote">Passport eligibility has not been assessed. No viewing booking, seller contact, offer submission, or payment is connected here.</p>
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
  useEffect(() => { window.scrollTo(0, 0); }, [route]);
  const page = segments[0] === 'costs' && segments.length === 1
    ? <CostEstimator key={`${query.get('price') ?? ''}:${query.get('currency') ?? ''}`} initialPrice={query.get('price')} initialCurrency={query.get('currency')} />
    : segments[0] === 'shortlist' && segments.length === 1
    ? <ShortlistView ids={shortlist.ids} toggle={toggleShortlist} navigate={navigate} collections={collections.collections}
      addToCollection={(collectionId, listingId) => collections.setListing(collectionId, listingId, true)} buyerPlan={buyerPlan.plan}
      moveRanked={buyerPlan.move} saveOffer={buyerPlan.saveOffer} clearOffer={buyerPlan.clearOffer} />
    : segments[0] === 'collections' && segments.length === 1
      ? <CollectionsView collections={collections.collections} createCollection={collections.create} renameCollection={collections.rename}
        deleteCollection={collections.remove} navigate={navigate} />
      : segments[0] === 'collections' && segments.length === 2 && segments[1]
        ? <CollectionDetailView collection={collections.collections.find((collection) => collection.id === decodeListingId(segments[1] ?? '')) ?? null}
          removeListing={(collectionId, listingId) => collections.setListing(collectionId, listingId, false)} navigate={navigate} />
    : segments[0] === 'compare' && segments.length === 1
      ? <CompareView ids={compareIdsFromQuery(query)} navigate={navigate} />
      : segments[0] === 'home' && segments.length === 2 && segments[1]
        ? <LiveDetail id={decodeListingId(segments[1])} navigate={navigate}
          isSaved={shortlist.isSaved(decodeListingId(segments[1]))} toggleShortlist={toggleShortlist} />
        : segments.length === 0 || (segments[0] === 'search' && segments.length === 1)
          ? <LiveSearch query={query} navigate={navigate} shortlistIds={shortlist.ids} toggleShortlist={toggleShortlist} />
          : <LiveNotFound path={route} navigate={navigate} />;
  return <div className="buyer live-buyer">
    <LiveHeader navigate={navigate} savedCount={shortlist.ids.length} collectionsCount={collections.collections.length} />
    {shortlist.error && <p className="live-storage-error" role="alert">{shortlist.error}</p>}
    {collections.error && <p className="live-storage-error" role="alert">{collections.error}</p>}
    {buyerPlan.error && <p className="live-storage-error" role="alert">{buyerPlan.error}</p>}
    {page}
  </div>;
}

export function LiveCatalogueApp() {
  return <BuyerAssumptionsProvider><LiveRoutes /></BuyerAssumptionsProvider>;
}

import { useEffect, useState, type FormEvent } from 'react';
import { fetchAuthorizedListings, LISTINGS_PAGE_SIZE, type AuthorizedListing, type AuthorizedListingsResponse } from './authorizedListings';
import { formatCatalogueAmount } from './publicCatalogue';

const ERROR = 'Data load nahi hua, retry karein.';

function ListingCard({ item, navigate, saved, toggle }: {
  item: AuthorizedListing; navigate: (to: string) => void; saved: boolean; toggle: (id: string) => void;
}) {
  return <article className="live-card consent-card">
    <div className="live-card-body">
      <a className="live-card-link" href={`#/home/${encodeURIComponent(item.id)}`}
        onClick={(event) => { event.preventDefault(); navigate(`/home/${encodeURIComponent(item.id)}`); }}>
        <h2>{item.title}</h2>
      </a>
      <p className="live-card-location">{item.location.city} · {item.location.country}</p>
      <div className="live-price-block"><span className="live-price-label">Price</span>
        <strong>{formatCatalogueAmount(item.price.amount, item.price.currency)}</strong></div>
      <p>Source: {item.source}</p>
      <p>Last updated: <time dateTime={item.last_updated}>{item.last_updated}</time></p>
      <div><h3>Kya check hua</h3>
        {item.checks_done.length ? <ul>{item.checks_done.map((check, index) => <li key={`${index}-${check}`}>{check}</li>)}</ul>
          : <p>Abhi koi check record nahi hua.</p>}
      </div>
      <p>Status: {item.status === 'available' ? 'available' : 'Availability unknown'}</p>
    </div>
    <div className="live-card-actions"><button type="button" className="live-secondary" aria-pressed={saved}
      aria-label={saved ? `Remove ${item.title} from shortlist` : `Save ${item.title} to shortlist`}
      onClick={() => toggle(item.id)}>{saved ? 'Remove' : 'Save'}</button>
      <a className="live-secondary" href={`/app.html?listing=${encodeURIComponent(item.id)}&form=viewing#/listing-requests`}>Request viewing</a>
      <a className="live-secondary" href={`/app.html?listing=${encodeURIComponent(item.id)}&form=report#/listing-requests`}>Report listing</a>
    </div>
  </article>;
}

export function AuthorizedBrowse({ query, navigate, shortlistIds, toggleShortlist }: {
  query: URLSearchParams; navigate: (to: string) => void; shortlistIds: string[]; toggleShortlist: (id: string) => void;
}) {
  // Support direct query URLs and the existing hash search routes/map links.
  const direct = new URLSearchParams(window.location.search);
  const params = window.location.hash.includes('?') ? query : direct;
  const country = params.get('country') ?? params.get('country_code') ?? '';
  const city = params.get('city') ?? '';
  const pageValue = Number(params.get('page') ?? 1);
  const page = Number.isSafeInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const [countryInput, setCountryInput] = useState(country);
  const [cityInput, setCityInput] = useState(city);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{ status: 'loading' | 'error' | 'ready'; data: AuthorizedListingsResponse | null }>({ status: 'loading', data: null });

  useEffect(() => { setCountryInput(country); setCityInput(city); }, [country, city]);
  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    setState({ status: 'loading', data: null });
    fetchAuthorizedListings({ country, city, page }, controller.signal)
      .then((data) => { if (current) setState({ status: 'ready', data }); })
      .catch(() => { if (current && !controller.signal.aborted) setState({ status: 'error', data: null }); });
    return () => { current = false; controller.abort(); };
  }, [country, city, page, retry]);

  const go = (nextPage: number, nextCountry = country, nextCity = city) => {
    const params = new URLSearchParams({ page: String(nextPage) });
    if (nextCountry.trim()) params.set('country', nextCountry.trim().toUpperCase());
    if (nextCity.trim()) params.set('city', nextCity.trim());
    navigate(`/search?${params.toString()}`);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); go(1, countryInput, cityInput); };
  const data = state.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / LISTINGS_PAGE_SIZE)) : 1;

  return <main className="live-main w consent-browse">
    <section className="live-intro"><h1>Browse homes</h1><p>Listing records, sources aur recorded checks dekhein. Availability unknown ho sakti hai.</p></section>
    <form className="live-search-form consent-search" onSubmit={submit}>
      <label>Country<input name="country" value={countryInput} onChange={(e) => setCountryInput(e.target.value)}
        maxLength={2} pattern="[A-Za-z]{2}" placeholder="IN" /></label>
      <label>City<input name="city" value={cityInput} onChange={(e) => setCityInput(e.target.value)} maxLength={255} /></label>
      <button type="submit" className="live-primary">Search homes</button>
      <button type="button" className="live-secondary" onClick={() => go(1, '', '')}>Clear filters</button>
    </form>
    {state.status === 'loading' && <div className="live-state" role="status"><span className="consent-spinner" aria-hidden="true" /> Listings load ho rahi hain…</div>}
    {state.status === 'error' && <div className="live-state live-error" role="alert"><p>{ERROR}</p>
      <button type="button" className="live-secondary" onClick={() => setRetry((value) => value + 1)}>Retry</button></div>}
    {state.status === 'ready' && data && <>
      {data.items.length === 0 ? <p className="live-state live-empty" role="status">
        {data.empty_reason === 'no_authorized_listings' ? 'Abhi koi authorized listing nahi hai.' : 'Is filter par kuch nahi mila — filters badlein.'}
      </p> : <div className="live-grid">{data.items.map((item) => <ListingCard key={item.id} item={item} navigate={navigate}
        saved={shortlistIds.includes(item.id)} toggle={toggleShortlist} />)}</div>}
      <nav className="live-pagination" aria-label="Listing pages">
        <button type="button" className="live-secondary" disabled={data.page <= 1} onClick={() => go(data.page - 1)}>Previous page</button>
        <span>Page {data.page} of {pages} · {data.total} listings</span>
        <button type="button" className="live-secondary" disabled={data.page * LISTINGS_PAGE_SIZE >= data.total} onClick={() => go(data.page + 1)}>Next page</button>
      </nav>
    </>}
  </main>;
}

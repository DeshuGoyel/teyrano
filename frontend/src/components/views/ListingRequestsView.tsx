import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import type { ViewingRequestItem, RequestPage, ListingIssueItem, IssueCategory } from '../../types/listingRequests';

export const requestField = 'min-h-11 w-full rounded-xl border border-line-strong bg-background px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand';
export const requestButton = 'min-h-11 rounded-xl border border-line-strong bg-background px-4 py-2 text-sm font-semibold text-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50';
export const requestPanel = 'min-w-0 break-words space-y-3 rounded-2xl border border-line bg-background p-4 sm:p-5';
const dateText = (value: string) => new Date(value).toLocaleString(undefined, { timeZoneName: 'short' });
const timezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

function utcInput(value: string): string {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) throw new Error('Choose a valid date and time.');
  return date.toISOString();
}

function ViewingRow({ item, refresh }: { item: ViewingRequestItem; refresh: () => void }) {
  const [proposing, setProposing] = useState(false);
  const [time, setTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = ['requested', 'proposed'].includes(item.status);
  const act = async (action: 'accept' | 'propose' | 'decline' | 'cancel') => {
    setBusy(true); setError(null);
    try {
      await api.respondViewing(item.id, { action, version: item.version,
        ...(action === 'propose' ? { proposed_at: utcInput(time) } : {}) });
      setProposing(false); refresh();
    } catch (e) { setError(errorMessage(e, 'Response could not be saved. Refresh and retry.')); }
    finally { setBusy(false); }
  };
  return <article className={requestPanel} aria-label={`Viewing request for ${item.listing_title}`}>
    <h3 className="font-bold text-ink">{item.listing_title}</h3>
    <p>Role: {item.role === 'buyer' ? 'Buyer' : 'Listing owner / agent'} · Status: {item.status}</p>
    <p>Proposed time: <time dateTime={item.proposed_at}>{dateText(item.proposed_at)}</time></p>
    <p className="text-sm text-ink-2">{item.proposed_by_me ? 'You proposed this time.' : 'This is the latest recorded proposal.'}</p>
    {item.status === 'confirmed' && <p role="status">Agreed time recorded in Teyrano. No external appointment or message was created.</p>}
    {!item.listing_actionable && <p className="text-sm text-ink-2">This listing no longer accepts new viewing agreements. You can still close your request.</p>}
    {error && <p role="alert" className="text-danger">{error}</p>}
    <div className="flex flex-wrap gap-2">
      {item.can_accept && <button className={requestButton} disabled={busy} onClick={() => void act('accept')}>Agree to proposed time</button>}
      {open && item.listing_actionable && <button className={requestButton} disabled={busy} aria-expanded={proposing}
        onClick={() => setProposing(!proposing)}>Propose another time</button>}
      {open && item.role === 'manager' && <button className={requestButton} disabled={busy} onClick={() => void act('decline')}>Decline request</button>}
      {(open || item.status === 'confirmed') && <button className={requestButton} disabled={busy} onClick={() => void act('cancel')}>Cancel request</button>}
    </div>
    {proposing && <form className="space-y-2" onSubmit={e => { e.preventDefault(); void act('propose'); }}>
      <label className="block" htmlFor={'proposal-'+item.id}>Alternative time ({timezone()})</label>
      <input className={requestField} id={'proposal-'+item.id} type="datetime-local" required value={time} onChange={e => setTime(e.target.value)} />
      <button className={requestButton} disabled={busy}>Send time proposal</button>
    </form>}
  </article>;
}

export function ListingRequestsView() {
  const query = new URLSearchParams(window.location.search);
  const [form, setForm] = useState<'viewing' | 'report'>(() => query.get('form') === 'report' ? 'report' : 'viewing');
  const [listingId, setListingId] = useState(() => query.get('listing') ?? '');
  const [time, setTime] = useState('');
  const [category, setCategory] = useState<IssueCategory>('price');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [scope, setScope] = useState<'mine' | 'incoming'>('mine');
  const [page, setPage] = useState(1);
  const [viewings, setViewings] = useState<RequestPage<ViewingRequestItem> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<RequestPage<ListingIssueItem> | null>(null);
  const [reportPage, setReportPage] = useState(1);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const reload = useCallback(() => setRefresh(n => n + 1), []);
  useEffect(() => {
    let current = true;
    setLoading(true); setLoadError(null); setViewings(null);
    api.getViewingRequests(scope, page).then(data => { if (current) setViewings(data); })
      .catch(e => { if (current) setLoadError(errorMessage(e, 'Requests could not be loaded.')); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [scope, page, refresh]);
  useEffect(() => {
    let current = true;
    setReports(null); setReportsError(null);
    api.getMyListingIssues(reportPage).then(data => { if (current) setReports(data); })
      .catch(e => { if (current) setReportsError(errorMessage(e, 'Reports could not be loaded.')); });
    return () => { current = false; };
  }, [reportPage, refresh]);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setSubmitError(null); setNotice(null);
    try {
      if (form === 'viewing') {
        await api.createViewingRequest(listingId.trim(), utcInput(time));
        setTime(''); setScope('mine'); setPage(1);
        setNotice('Viewing request saved. The other party must agree; no calendar booking, email or SMS was sent.');
      } else {
        await api.createListingIssue(listingId.trim(), category, description.trim());
        setDescription(''); setReportPage(1);
        setNotice('Report saved to the private admin queue. The listing has not been automatically hidden.');
      }
      reload();
    } catch (e) { setSubmitError(errorMessage(e, 'Could not save. Please retry.')); }
    finally { setBusy(false); }
  };
  return <div className="space-y-5 text-ink">
    <header><h1 className="text-2xl font-bold">Viewing requests &amp; listing reports</h1>
      <p className="mt-2 text-sm text-ink-2">Only signed-in parties can agree viewing times. Reports stay private to you and platform administrators.</p></header>
    <section className={requestPanel} aria-labelledby="new-listing-action">
      <h2 id="new-listing-action" className="text-lg font-bold">Contact through a recorded request</h2>
      <div className="flex flex-wrap gap-2">
        <button className={requestButton} aria-pressed={form === 'viewing'} onClick={() => { setForm('viewing'); setSubmitError(null); setNotice(null); }}>Request viewing</button>
        <button className={requestButton} aria-pressed={form === 'report'} onClick={() => { setForm('report'); setSubmitError(null); setNotice(null); }}>Report listing</button>
      </div>
      <form className="space-y-3" onSubmit={e => void submit(e)}>
        <label className="block">Listing reference
          <input className={requestField} required maxLength={100} value={listingId} onChange={e => setListingId(e.target.value)} />
        </label>
        <p className="text-sm text-ink-2">Use Request viewing or Report listing on a buyer catalogue card to prefill this reference.</p>
        {form === 'viewing' ? <>
          <label className="block">Preferred date and time ({timezone()})
            <input className={requestField} type="datetime-local" required value={time} onChange={e => setTime(e.target.value)} />
          </label>
          <p className="text-sm text-ink-2">Choose a future time within 180 days. Times are stored in UTC and shown in your device timezone. Only you and the current listing owner/agent can see the request. This requests a time; it does not book an appointment.</p>
        </> : <>
          <label className="block">Issue category<select className={requestField} value={category} onChange={e => setCategory(e.target.value as IssueCategory)}>
            <option value="price">Price</option><option value="photos">Photos</option><option value="availability">Availability</option>
            <option value="misleading_details">Misleading details</option><option value="other">Other</option>
          </select></label>
          <label className="block">What needs review?<textarea className={requestField} required minLength={10} maxLength={2000}
            value={description} onChange={e => setDescription(e.target.value)} /></label>
          <p className="text-sm text-ink-2">Admin review does not automatically remove a listing. Do not include passwords, identity documents or someone else's contact details.</p>
        </>}
        {submitError && <p role="alert" className="text-danger">{submitError}</p>}
        <button className={requestButton} disabled={busy}>{busy ? 'Saving…' : form === 'viewing' ? 'Send viewing request' : 'Submit private report'}</button>
      </form>
      {notice && <p role="status">{notice}</p>}
    </section>
    <section className={requestPanel} aria-labelledby="viewing-inbox">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="viewing-inbox" className="text-lg font-bold">Viewing inbox</h2>
        <button className={requestButton} onClick={reload}>Refresh requests</button></div>
      <div className="flex flex-wrap gap-2">{(['mine', 'incoming'] as const).map(value => <button className={requestButton} key={value}
        aria-pressed={scope === value} onClick={() => { setScope(value); setPage(1); }}>{value === 'mine' ? 'My requests' : 'Owner / agent inbox'}</button>)}</div>
      {loading && <p role="status">Loading viewing requests…</p>}
      {loadError && <p role="alert" className="text-danger">{loadError}</p>}
      {viewings && !viewings.items.length && <p>No viewing requests in this inbox.</p>}
      {viewings?.items.map(item => <ViewingRow key={item.id+':'+item.version} item={item} refresh={reload} />)}
      {viewings && <div className="flex flex-wrap items-center gap-3" aria-label="Viewing pagination">
        <button className={requestButton} disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous requests</button>
        <span>Page {viewings.page} · {viewings.total} requests</span>
        <button className={requestButton} disabled={page * 20 >= viewings.total} onClick={() => setPage(p => p + 1)}>Next requests</button>
      </div>}
    </section>
    <section className={requestPanel} aria-labelledby="own-reports"><h2 id="own-reports" className="text-lg font-bold">My private listing reports</h2>
      {reportsError && <p role="alert" className="text-danger">{reportsError}</p>}
      {!reports && !reportsError && <p role="status">Loading your reports…</p>}
      {reports && !reports.items.length && <p>No listing reports submitted.</p>}
      {reports?.items.map(report => <article key={report.id} className={requestPanel}>
        <h3 className="font-semibold">{report.category} · Listing {report.listing_id}</h3>
        <p className="whitespace-pre-wrap break-words">{report.description}</p><p>Status: {report.status}</p>
      </article>)}
      {reports && <div className="flex flex-wrap items-center gap-3" aria-label="Report pagination">
        <button className={requestButton} disabled={reportPage === 1} onClick={() => setReportPage(p => p - 1)}>Previous reports</button>
        <span>Page {reports.page} · {reports.total} reports</span>
        <button className={requestButton} disabled={reportPage * 20 >= reports.total} onClick={() => setReportPage(p => p + 1)}>Next reports</button>
      </div>}
    </section>
  </div>;
}

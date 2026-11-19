import { useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { useApp } from '../../context/AppContext';
import { errorMessage } from '../../lib/errors';
import type { AdminIssueItem, RequestPage } from '../../types/listingRequests';
import { requestButton, requestField, requestPanel } from './ListingRequestsView';

function ReportReview({ report, reload, own }: { report: AdminIssueItem; reload: () => void; own: boolean }) {
  const [status, setStatus] = useState<'reviewing' | 'resolved' | 'dismissed'>('reviewing');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return <article className={requestPanel}>
    <h3 className="font-semibold">{report.category} · Listing {report.listing_id}</h3>
    <p className="whitespace-pre-wrap break-words">{report.description || 'Report content removed with account deletion.'}</p>
    <p>Status: {report.status} · Reporter reference: {report.reporter_id}</p>
    {report.review_note && <p className="whitespace-pre-wrap break-words">Private review note: {report.review_note}</p>}
    {['open', 'reviewing'].includes(report.status) && (own ? <p>Another administrator must review your own report.</p> :
      <form className="space-y-2" onSubmit={async e => {
        e.preventDefault(); setBusy(true); setError(null);
        try { await api.reviewListingIssue(report.id, status, reason.trim(), report.version); reload(); }
        catch (e) { setError(errorMessage(e, 'Review could not be saved.')); }
        finally { setBusy(false); }
      }}>
        <label className="block">Review outcome<select className={requestField} value={status} onChange={e => setStatus(e.target.value as typeof status)}>
          <option value="reviewing">Reviewing</option><option value="resolved">Resolved</option><option value="dismissed">Dismissed</option>
        </select></label>
        <label className="block">Private review reason<textarea className={requestField} value={reason} onChange={e => setReason(e.target.value)} required minLength={3} maxLength={1000} /></label>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <button className={requestButton} disabled={busy}>{busy ? 'Saving…' : 'Save report review'}</button>
      </form>)}
  </article>;
}

export function ListingIssueReviewPanel() {
  const { user } = useApp();
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RequestPage<AdminIssueItem> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const reload = () => setRevision(n => n + 1);
  useEffect(() => {
    if (!user?.is_admin) return;
    let current = true;
    setData(null); setError(null);
    api.getAdminListingIssues(status, page).then(result => { if (current) setData(result); })
      .catch(e => { if (current) setError(errorMessage(e, 'Report queue could not be loaded.')); });
    return () => { current = false; };
  }, [user?.is_admin, status, page, revision]);
  if (!user?.is_admin) return null;
  return <section className={requestPanel} aria-labelledby="listing-report-queue">
    <h2 id="listing-report-queue" className="text-lg font-bold">Private listing issue queue</h2>
    <p className="text-sm text-ink-2">Review notes stay admin-only. Saving a review does not hide, publish or edit the listing.</p>
    <div className="flex flex-wrap items-end gap-3">
      <label>Status filter<select className={requestField} value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
        {['open', 'reviewing', 'resolved', 'dismissed', 'all'].map(value => <option key={value}>{value}</option>)}
      </select></label><button className={requestButton} onClick={reload}>Refresh issue queue</button>
    </div>
    {error && <p role="alert" className="text-danger">{error}</p>}
    {!data && !error && <p role="status">Loading issue reports…</p>}
    {data && !data.items.length && <p>No reports match this filter.</p>}
    {data?.items.map(report => <ReportReview key={report.id+':'+report.version} report={report} reload={reload} own={report.reporter_id === user.id} />)}
    {data && <div className="flex flex-wrap items-center gap-3">
      <button className={requestButton} disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous issue page</button>
      <span>Page {data.page} · {data.total} reports</span>
      <button className={requestButton} disabled={page * 20 >= data.total} onClick={() => setPage(p => p + 1)}>Next issue page</button>
    </div>}
  </section>;
}

import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { useApp, initialTabFromHash } from '../../context/AppContext';
import { errorMessage } from '../../lib/errors';
const button='min-h-11 rounded-xl border border-line px-4 py-2 focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50';
export function NotificationsView() {
  const { user, setActiveTab }=useApp();
  const [data,setData]=useState<Awaited<ReturnType<typeof api.getNotifications>> | null>(null);
  const [page,setPage]=useState(1);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const reload=useCallback(async()=>{
    setLoading(true);setError('');
    try { setData(await api.getNotifications(page)); }
    catch(cause){ setError(errorMessage(cause,'Notifications could not be loaded. Retry.')); }
    finally{setLoading(false);}
  },[page]);
  useEffect(()=>{if(user) void reload();},[reload,user]);
  const read=async(id:string)=>{
    setBusy(true);setError('');
    try { await api.markNotificationRead(id);await reload(); }
    catch(cause){setError(errorMessage(cause,'Could not mark notification read.'));}
    finally{setBusy(false);}
  };
  return <section className="mx-auto max-w-3xl space-y-4 p-4"><h1 className="text-2xl font-bold">Notifications</h1>
    <p>Private updates for viewing requests, issue reports and onboarding. Email alerts are not enabled.</p>
    {!user ? <p>Sign in to see your notifications.</p> : <>
      <button className={button} onClick={()=>void reload()}>Refresh notifications</button>
      {error && <p role="alert">{error}</p>}
      {loading ? <p role="status">Loading notifications…</p> : !error && data && <>
        <p aria-live="polite">Unread: {data.unread_count}</p>
        {!data.items.length && <p>No notifications yet.</p>}
        {data.items.map(item=><article className="space-y-2 rounded-xl border border-line p-4" key={item.id}><h2 className="font-bold">{item.title}</h2><p>{new Date(item.created_at).toLocaleString()} · {item.read_at ? 'Read' : 'Unread'}</p>
          <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>setActiveTab(initialTabFromHash('#/'+item.target_tab))}>Open related workspace</button>
            {!item.read_at && <button className={button} disabled={busy} onClick={()=>void read(item.id)}>Mark as read</button>}</div></article>)}
        <nav aria-label="Notification pages" className="flex items-center gap-3"><button className={button} disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {data.page}</span><button className={button} disabled={page*20>=data.total} onClick={()=>setPage(page+1)}>Next</button></nav>
      </>}
    </>}
  </section>;
}

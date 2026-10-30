import React, { useEffect, useState } from 'react';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Lock,
  Download,
  Upload,
  UserCheck,
  Send,
} from 'lucide-react';
import { api } from '../../services/apiClient';

// Shapes returned by the real, party-scoped /deals endpoints.
interface DealUser {
  id: string;
  name: string;
  email: string;
}
interface DealParticipant {
  id: string;
  user_id: string;
  role: string;
  is_active: boolean;
  user?: DealUser | null;
}
interface DealMilestone {
  id: string;
  title: string;
  stage: string;
  status: string;
  due_date?: string | null;
  completed_at?: string | null;
  notes?: string | null;
}
interface DealDocument {
  id: string;
  document_type: string;
  file_url: string;
  file_name: string;
  file_size?: number | null;
  status: string;
  is_confidential: boolean;
  requires_signature: boolean;
}
interface DealMessage {
  id: string;
  content: string;
  message_type: string;
  is_ai_generated: boolean;
  created_at: string;
  sender?: DealUser | null;
}
interface DealRoom {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  current_stage: string;
  agreed_price: number;
  currency: string;
  earnest_money_amount?: number | null;
  earnest_money_status?: string | null;
  escrow_partner?: string | null;
  escrow_reference?: string | null;
  registration_date?: string | null;
  possession_date?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
interface DealRoomDetail extends DealRoom {
  participants: DealParticipant[];
  milestones: DealMilestone[];
  documents: DealDocument[];
  messages: DealMessage[];
}

const STAGE_ORDER = [
  'offer_submitted',
  'earnest_money',
  'legal_verification',
  'loan_processing',
  'registration',
  'possession',
];

const STAGE_LABEL: Record<string, string> = {
  offer_submitted: '1. Offer',
  earnest_money: '2. Escrow',
  legal_verification: '3. Legal Audit',
  loan_processing: '4. Bank Loan',
  registration: '5. SRO Registry',
  possession: '6. Possession',
};

function humanize(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatMoney(amount?: number | null, currency = 'INR'): string {
  if (amount == null) return '—';
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString()}`;
  }
}

function formatBytes(bytes?: number | null): string {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
}

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

export const DealRoomView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'milestones' | 'documents' | 'chat'>('milestones');
  const [rooms, setRooms] = useState<DealRoom[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<DealRoomDetail | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load the rooms the current user is a party to.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await api.getDealRooms();
        if (cancelled) return;
        const deals = list as DealRoom[];
        setRooms(deals);
        if (deals.length > 0) setSelectedId(deals[0].id);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Could not load deal rooms from the server.');
      } finally {
        if (!cancelled) setListLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load the selected room's full detail (participants, milestones, docs, audit feed).
  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    setDetailLoading(true);
    (async () => {
      try {
        const room = await api.getDealRoomDetail(selectedId);
        if (!cancelled) setDetail(room as DealRoomDetail);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Could not load this deal room.');
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const currentIndex = detail
    ? detail.current_stage === 'completed'
      ? STAGE_ORDER.length
      : STAGE_ORDER.indexOf(detail.current_stage)
    : -1;

  const buyerName = detail?.participants.find((p) => p.user?.id === detail.buyer_id)?.user?.name;
  const sellerName = detail?.participants.find((p) => p.user?.id === detail.seller_id)?.user?.name;

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error} — showing nothing rather than placeholder data.</span>
        </div>
      )}

      {listLoading && <div className="text-xs text-slate-400">Loading your deal rooms…</div>}

      {!listLoading && !error && rooms.length === 0 && (
        <div className="bg-[#101623] border border-slate-800 rounded-3xl p-8 text-center space-y-2 shadow-xl">
          <Lock className="w-6 h-6 text-slate-500 mx-auto" />
          <h3 className="text-sm font-bold text-slate-200">No deal rooms yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            A deal room is created when an offer is accepted and both parties enter transaction mode. Rooms are
            visible only to their buyer, seller and invited participants.
          </p>
        </div>
      )}

      {/* Room switcher — only shown when the user belongs to more than one room */}
      {rooms.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {rooms.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelectedId(r.id)}
              className={`py-1.5 px-3 rounded-xl text-[11px] font-semibold border transition-all ${
                r.id === selectedId
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
                  : 'bg-[#1A2234] text-slate-300 border-slate-700 hover:border-indigo-500/50'
              }`}
            >
              #{r.id.slice(0, 8)} • {humanize(r.current_stage)}
            </button>
          ))}
        </div>
      )}

      {detailLoading && !detail && <div className="text-xs text-slate-400">Loading deal room…</div>}

      {detail && (
        <>
          {/* Top Banner */}
          <div className="bg-[#101623] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                    Deal Room #{detail.id.slice(0, 8)}
                  </span>
                  <span className="text-xs text-slate-400">Stage: {humanize(detail.current_stage)}</span>
                  {!detail.is_active && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 font-bold uppercase">
                      Closed
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-bold text-white mt-1">
                  Transaction Room · Listing {detail.listing_id.slice(0, 8)}
                </h2>
                <p className="text-xs text-slate-400">
                  Buyer: {buyerName || detail.buyer_id.slice(0, 8)} • Seller: {sellerName || detail.seller_id.slice(0, 8)}
                </p>
              </div>

              <div className="flex items-center space-x-4 bg-[#1A2234] p-3 rounded-2xl border border-slate-700">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Agreed Deal Value</span>
                  <span className="text-xl font-extrabold text-white">
                    {formatMoney(detail.agreed_price, detail.currency)}
                  </span>
                </div>
                <div className="border-l border-slate-700 pl-4">
                  <span className="text-[10px] uppercase font-bold text-emerald-400 block">Earnest Money</span>
                  <span className="text-sm font-bold text-emerald-300">
                    {formatMoney(detail.earnest_money_amount, detail.currency)}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    {detail.earnest_money_status ? humanize(detail.earnest_money_status) : 'Not recorded'}
                  </span>
                </div>
              </div>
            </div>

            {/* Visual Stage Gates */}
            <div className="pt-2">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center text-xs">
                {STAGE_ORDER.map((stage, i) => {
                  const status =
                    currentIndex >= STAGE_ORDER.length || i < currentIndex
                      ? 'done'
                      : i === currentIndex
                      ? 'active'
                      : 'pending';
                  return (
                    <div
                      key={stage}
                      className={`py-2 px-1 rounded-xl border text-[11px] font-semibold transition-all ${
                        status === 'done'
                          ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                          : status === 'active'
                          ? 'bg-indigo-600/30 border-indigo-500 text-indigo-300 shadow-lg shadow-indigo-600/20 animate-pulse'
                          : 'bg-[#1A2234] border-slate-800 text-slate-500'
                      }`}
                    >
                      {STAGE_LABEL[stage]}
                    </div>
                  );
                })}
              </div>
              {detail.current_stage === 'cancelled' || detail.current_stage === 'disputed' ? (
                <div className="mt-2 flex items-center space-x-1.5 text-[11px] text-rose-300">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>This room is {humanize(detail.current_stage)} — stage gates are frozen.</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Participants Bar */}
          <div className="bg-[#101623] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
            <span className="text-xs text-slate-400 font-medium">
              Deal Participants ({detail.participants.length}):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {detail.participants.length === 0 && (
                <span className="text-[11px] text-slate-500">No participants recorded</span>
              )}
              {detail.participants.map((p) => (
                <div
                  key={p.id}
                  className="px-2.5 py-1 rounded-xl border border-slate-700 bg-[#1A2234] text-xs font-medium flex items-center space-x-1.5 text-slate-300"
                >
                  <UserCheck className="w-3 h-3" />
                  <span>
                    <strong className="text-white">{p.role}:</strong> {p.user?.name || p.user_id.slice(0, 8)}
                  </span>
                </div>
              ))}
              {detail.escrow_partner && (
                <div className="px-2.5 py-1 rounded-xl border border-emerald-500/30 bg-emerald-500/20 text-xs font-medium flex items-center space-x-1.5 text-emerald-300">
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    <strong>Escrow:</strong> {detail.escrow_partner}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Sub-view Switcher Tabs */}
          <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
            {(['milestones', 'documents', 'chat'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`py-2 px-4 rounded-xl text-xs font-semibold capitalize transition-all ${
                  activeTab === t
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#1A2234]'
                }`}
              >
                {t === 'milestones' ? 'Transaction Milestones' : t === 'documents' ? 'Document Vault' : 'Deal Room Audit Feed'}
              </button>
            ))}
          </div>

          {/* View Content */}
          {activeTab === 'milestones' && (
            <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
              {detail.milestones.length === 0 && (
                <div className="text-xs text-slate-500 text-center py-6">No milestones recorded yet.</div>
              )}
              {detail.milestones.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs transition-all ${
                    m.status === 'completed'
                      ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-200'
                      : m.status === 'in_progress'
                      ? 'bg-indigo-950/30 border-indigo-500/50 text-white shadow-md'
                      : 'bg-[#1A2234] border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {m.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : m.status === 'in_progress' ? (
                      <Clock className="w-5 h-5 text-indigo-400 animate-spin shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-slate-600 shrink-0" />
                    )}
                    <div>
                      <h4 className="font-bold text-sm text-slate-100">{m.title}</h4>
                      <span className="text-[11px] text-slate-400">
                        {humanize(m.stage)} Phase •{' '}
                        {m.status === 'completed' ? formatDate(m.completed_at) : `Due ${formatDate(m.due_date)}`}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                      m.status === 'completed'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : m.status === 'in_progress'
                        ? 'bg-indigo-500/20 text-indigo-300'
                        : m.status === 'blocked'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    {humanize(m.status)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="text-xs text-slate-400 font-medium">Deal Document Vault</span>
                <button className="py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center space-x-1.5 shadow-md">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Deed / NOC</span>
                </button>
              </div>

              <div className="space-y-2">
                {detail.documents.length === 0 && (
                  <div className="text-xs text-slate-500 text-center py-6">No documents uploaded yet.</div>
                )}
                {detail.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 bg-[#1A2234] rounded-2xl border border-slate-700/60 flex items-center justify-between text-xs hover:border-indigo-500/40 transition-colors"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <FileText className="w-5 h-5 text-indigo-400 shrink-0" />
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-100 flex items-center space-x-1.5 truncate">
                          <span className="truncate">{doc.file_name}</span>
                          {doc.is_confidential && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 shrink-0">
                              Private
                            </span>
                          )}
                          {doc.requires_signature && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                              Signature
                            </span>
                          )}
                        </h4>
                        <span className="text-[11px] text-slate-400">
                          {humanize(doc.document_type)} • {formatBytes(doc.file_size)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {humanize(doc.status)}
                      </span>
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="bg-[#101623] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
              <div className="space-y-3 text-xs">
                {detail.messages.length === 0 && (
                  <div className="text-xs text-slate-500 text-center py-6">No messages in this deal room yet.</div>
                )}
                {detail.messages.map((m) => (
                  <div key={m.id} className="p-3 rounded-2xl bg-[#1A2234] border border-slate-800">
                    <div className="flex items-center justify-between mb-1">
                      <strong className={m.is_ai_generated ? 'text-indigo-300' : 'text-purple-300'}>
                        {m.sender?.name || (m.is_ai_generated ? 'AI Assistant' : 'System')}
                        {m.is_ai_generated && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.2 rounded bg-indigo-500/20 border border-indigo-500/30">
                            AI
                          </span>
                        )}
                      </strong>
                      <span className="text-[10px] text-slate-500">{formatDateTime(m.created_at)}</span>
                    </div>
                    <p className="text-slate-300 whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center space-x-2 pt-2 border-t border-slate-800">
                <input
                  disabled
                  placeholder="Messaging is not wired yet — use the API until the composer ships."
                  className="flex-1 bg-[#1A2234] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-400 disabled:opacity-70"
                />
                <button
                  disabled
                  className="p-2 rounded-xl bg-indigo-600/40 text-white/60 cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

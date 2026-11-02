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
import { errorMessage } from '../../lib/errors';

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
        const first = deals[0];
        if (first) setSelectedId(first.id);
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, 'Could not load deal rooms from the server.'));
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
      } catch (e) {
        if (!cancelled) setError(errorMessage(e, 'Could not load this deal room.'));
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
      {/* Page header — present in the empty state too, so the view always says where it is */}
      <div>
        <div className="flex items-center space-x-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E3F0EB] text-[#0B4738] border border-[#BCDCCF] uppercase tracking-wider">
            Escrow &amp; Transactions
          </span>
          <span className="text-xs text-[#5F646D]">Milestones • documents • participants</span>
        </div>
        <h2 className="text-2xl font-bold text-[#15171A] mt-1">Deal Room &amp; Escrow</h2>
        <p className="text-sm text-[#5F646D]">
          Every step of a transaction in one room, visible only to its buyer, seller and invited participants.
        </p>
      </div>

      {error && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBEAE7] border border-[#E7BDB7] text-[#B4362B] text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error} — showing nothing rather than placeholder data.</span>
        </div>
      )}

      {listLoading && <div className="text-xs text-[#5F646D]">Loading your deal rooms…</div>}

      {!listLoading && !error && rooms.length === 0 && (
        <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl p-8 text-center space-y-2 shadow-xl">
          <Lock className="w-6 h-6 text-[#5F646D] mx-auto" />
          <h3 className="text-sm font-bold text-[#2A2E34]">No deal rooms yet</h3>
          <p className="text-xs text-[#5F646D] max-w-md mx-auto">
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
                  ? 'bg-[#0F5C48] text-white border-[#0F5C48] shadow-md shadow-[#0F5C48]/10'
                  : 'bg-[#F1EFEA] text-[#3D4148] border-[#E6E3DC] hover:border-[#BCDCCF]'
              }`}
            >
              #{r.id.slice(0, 8)} • {humanize(r.current_stage)}
            </button>
          ))}
        </div>
      )}

      {detailLoading && !detail && <div className="text-xs text-[#5F646D]">Loading deal room…</div>}

      {detail && (
        <>
          {/* Top Banner */}
          <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl p-6 shadow-lg space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E3F0EB] text-[#0B4738] border border-[#BCDCCF] uppercase tracking-wider">
                    Deal Room #{detail.id.slice(0, 8)}
                  </span>
                  <span className="text-xs text-[#5F646D]">Stage: {humanize(detail.current_stage)}</span>
                  {!detail.is_active && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F1EFEA] text-[#3D4148] font-bold uppercase">
                      Closed
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-bold text-[#15171A] mt-1">
                  Transaction Room · Listing {detail.listing_id.slice(0, 8)}
                </h2>
                <p className="text-xs text-[#5F646D]">
                  Buyer: {buyerName || detail.buyer_id.slice(0, 8)} • Seller: {sellerName || detail.seller_id.slice(0, 8)}
                </p>
              </div>

              <div className="flex items-center space-x-4 bg-[#F1EFEA] p-3 rounded-2xl border border-[#E6E3DC]">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#5F646D] block">Agreed Deal Value</span>
                  <span className="text-xl font-extrabold text-[#15171A]">
                    {formatMoney(detail.agreed_price, detail.currency)}
                  </span>
                </div>
                <div className="border-l border-[#E6E3DC] pl-4">
                  <span className="text-[10px] uppercase font-bold text-[#0F5C48] block">Earnest Money</span>
                  <span className="text-sm font-bold text-[#0B4738]">
                    {formatMoney(detail.earnest_money_amount, detail.currency)}
                  </span>
                  <span className="block text-[10px] text-[#5F646D]">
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
                          ? 'bg-[#E3F0EB]/40 border-[#BCDCCF] text-[#0B4738]'
                          : status === 'active'
                          ? 'bg-[#E3F0EB] border-[#0F5C48] text-[#0B4738] shadow-lg shadow-[#0F5C48]/10'
                          : 'bg-[#F1EFEA] border-[#E6E3DC] text-[#5F646D]'
                      }`}
                    >
                      {STAGE_LABEL[stage]}
                    </div>
                  );
                })}
              </div>
              {detail.current_stage === 'cancelled' || detail.current_stage === 'disputed' ? (
                <div className="mt-2 flex items-center space-x-1.5 text-[11px] text-[#B4362B]">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>This room is {humanize(detail.current_stage)} — stage gates are frozen.</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Participants Bar */}
          <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
            <span className="text-xs text-[#5F646D] font-medium">
              Deal Participants ({detail.participants.length}):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {detail.participants.length === 0 && (
                <span className="text-[11px] text-[#5F646D]">No participants recorded</span>
              )}
              {detail.participants.map((p) => (
                <div
                  key={p.id}
                  className="px-2.5 py-1 rounded-xl border border-[#E6E3DC] bg-[#F1EFEA] text-xs font-medium flex items-center space-x-1.5 text-[#3D4148]"
                >
                  <UserCheck className="w-3 h-3" />
                  <span>
                    <strong className="text-[#15171A]">{p.role}:</strong> {p.user?.name || p.user_id.slice(0, 8)}
                  </span>
                </div>
              ))}
              {detail.escrow_partner && (
                <div className="px-2.5 py-1 rounded-xl border border-[#BCDCCF] bg-[#E3F0EB] text-xs font-medium flex items-center space-x-1.5 text-[#0B4738]">
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    <strong>Escrow:</strong> {detail.escrow_partner}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Sub-view Switcher Tabs */}
          <div className="flex items-center space-x-2 border-b border-[#E6E3DC] pb-2">
            {(['milestones', 'documents', 'chat'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`py-2 px-4 rounded-xl text-xs font-semibold capitalize transition-all ${
                  activeTab === t
                    ? 'bg-[#0F5C48] text-white shadow-md shadow-[#0F5C48]/10'
                    : 'text-[#5F646D] hover:text-[#2A2E34] hover:bg-[#F1EFEA]'
                }`}
              >
                {t === 'milestones' ? 'Transaction Milestones' : t === 'documents' ? 'Document Vault' : 'Deal Room Audit Feed'}
              </button>
            ))}
          </div>

          {/* View Content */}
          {activeTab === 'milestones' && (
            <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl p-5 shadow-xl space-y-3">
              {detail.milestones.length === 0 && (
                <div className="text-xs text-[#5F646D] text-center py-6">No milestones recorded yet.</div>
              )}
              {detail.milestones.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs transition-all ${
                    m.status === 'completed'
                      ? 'bg-[#E3F0EB]/20 border-[#BCDCCF] text-[#2A2E34]'
                      : m.status === 'in_progress'
                      ? 'bg-[#E3F0EB]/30 border-[#BCDCCF] text-[#15171A] shadow-md'
                      : 'bg-[#F1EFEA] border-[#E6E3DC] text-[#5F646D]'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {m.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-[#0F5C48] shrink-0" />
                    ) : m.status === 'in_progress' ? (
                      <Clock className="w-5 h-5 text-[#0F5C48] animate-spin shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-[#E6E3DC] shrink-0" />
                    )}
                    <div>
                      <h4 className="font-bold text-sm text-[#15171A]">{m.title}</h4>
                      <span className="text-[11px] text-[#5F646D]">
                        {humanize(m.stage)} Phase •{' '}
                        {m.status === 'completed' ? formatDate(m.completed_at) : `Due ${formatDate(m.due_date)}`}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                      m.status === 'completed'
                        ? 'bg-[#E3F0EB] text-[#0B4738]'
                        : m.status === 'in_progress'
                        ? 'bg-[#E3F0EB] text-[#0B4738]'
                        : m.status === 'blocked'
                        ? 'bg-[#FBEAE7] text-[#B4362B]'
                        : 'bg-[#F1EFEA] text-[#5F646D]'
                    }`}
                  >
                    {humanize(m.status)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-[#E6E3DC]">
                <span className="text-xs text-[#5F646D] font-medium">Deal Document Vault</span>
                <button className="py-1.5 px-3 rounded-xl bg-[#0F5C48] hover:bg-[#0B4738] text-white font-semibold text-xs flex items-center space-x-1.5 shadow-md">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Deed / NOC</span>
                </button>
              </div>

              <div className="space-y-2">
                {detail.documents.length === 0 && (
                  <div className="text-xs text-[#5F646D] text-center py-6">No documents uploaded yet.</div>
                )}
                {detail.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 bg-[#F1EFEA] rounded-2xl border border-[#E6E3DC] flex items-center justify-between text-xs hover:border-[#BCDCCF] transition-colors"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <FileText className="w-5 h-5 text-[#0F5C48] shrink-0" />
                      <div className="min-w-0">
                        <h4 className="font-bold text-[#15171A] flex items-center space-x-1.5 truncate">
                          <span className="truncate">{doc.file_name}</span>
                          {doc.is_confidential && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#FBEAE7] text-[#B4362B] border border-[#E7BDB7] shrink-0">
                              Private
                            </span>
                          )}
                          {doc.requires_signature && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#FCF2E2] text-[#8A5200] border border-[#EBD3A8] shrink-0">
                              Signature
                            </span>
                          )}
                        </h4>
                        <span className="text-[11px] text-[#5F646D]">
                          {humanize(doc.document_type)} • {formatBytes(doc.file_size)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#E3F0EB] text-[#0B4738] border border-[#BCDCCF]">
                        {humanize(doc.status)}
                      </span>
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-[#F1EFEA] text-[#3D4148] hover:text-[#15171A]"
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
            <div className="bg-[#FFFFFF] border border-[#E6E3DC] rounded-3xl p-5 shadow-xl space-y-4">
              <div className="space-y-3 text-xs">
                {detail.messages.length === 0 && (
                  <div className="text-xs text-[#5F646D] text-center py-6">No messages in this deal room yet.</div>
                )}
                {detail.messages.map((m) => (
                  <div key={m.id} className="p-3 rounded-2xl bg-[#F1EFEA] border border-[#E6E3DC]">
                    <div className="flex items-center justify-between mb-1">
                      <strong className={m.is_ai_generated ? 'text-[#0B4738]' : 'text-[#0F766E]'}>
                        {m.sender?.name || (m.is_ai_generated ? 'AI Assistant' : 'System')}
                        {m.is_ai_generated && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.2 rounded bg-[#E3F0EB] border border-[#BCDCCF]">
                            AI
                          </span>
                        )}
                      </strong>
                      <span className="text-[10px] text-[#5F646D]">{formatDateTime(m.created_at)}</span>
                    </div>
                    <p className="text-[#3D4148] whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center space-x-2 pt-2 border-t border-[#E6E3DC]">
                <input
                  disabled
                  placeholder="Messaging is not wired yet — use the API until the composer ships."
                  className="flex-1 bg-[#F1EFEA] border border-[#E6E3DC] rounded-xl px-3 py-2 text-xs text-[#5F646D] disabled:opacity-70"
                />
                <button
                  disabled
                  aria-label="Send message (not available yet)"
                  className="p-2 rounded-xl bg-[#E3F0EB] text-[#15171A]/60 cursor-not-allowed"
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

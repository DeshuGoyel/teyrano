import React, { useEffect, useState } from 'react';
import {
  FileText,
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
import { EscrowTrackerResponse } from '../../types/api';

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
  const [activeTab, setActiveTab] = useState<'escrow' | 'milestones' | 'documents' | 'chat'>('escrow');
  const [rooms, setRooms] = useState<DealRoom[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<DealRoomDetail | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  // Workspace-scoped milestone records; no payment or escrow provider is connected.
  const [escrowTracker, setEscrowTracker] = useState<EscrowTrackerResponse | null>(null);
  const [escrowLoading, setEscrowLoading] = useState(false);
  const [escrowError, setEscrowError] = useState<string | null>(null);
  const [attestBusy, setAttestBusy] = useState(false);
  const [attestError, setAttestError] = useState<string | null>(null);

  // Deal document linking (POST /deals/rooms/{id}/documents). The vault stores
  // a link a party supplies; binary file hosting is not wired, so the form
  // says "link", never "upload".
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [docUrl, setDocUrl] = useState('');
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('contract');
  const [docSaving, setDocSaving] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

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

  // Re-read the selected room so a freshly posted message appears from the
  // server's own rows, not from an optimistic local echo.
  async function reloadDetail(id: string) {
    try {
      const room = await api.getDealRoomDetail(id);
      setDetail(room as DealRoomDetail);
    } catch (e) {
      setError(errorMessage(e, 'Could not refresh this deal room.'));
    }
  }

  // Load the escrow milestone tracker for the selected room
  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    setEscrowLoading(true);
    setEscrowError(null);
    (async () => {
      try {
        const tracker = await api.getEscrowTracker(selectedId);
        if (!cancelled) setEscrowTracker(tracker);
      } catch (e) {
        if (!cancelled) setEscrowError(errorMessage(e, 'Could not load escrow milestones.'));
      } finally {
        if (!cancelled) setEscrowLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  async function handleAttestMilestone(milestoneKey: string) {
    if (!selectedId || attestBusy) return;
    setAttestBusy(true);
    setAttestError(null);
    try {
      const updated = await api.attestEscrowMilestone(selectedId, {
        milestone_key: milestoneKey,
        status: 'completed',
      });
      setEscrowTracker(updated);
      await reloadDetail(selectedId);
    } catch (e) {
      setAttestError(errorMessage(e, 'Could not record milestone attestation.'));
    } finally {
      setAttestBusy(false);
    }
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text || !selectedId || sending) return;
    setSending(true);
    setError(null);
    try {
      await api.sendDealRoomMessage(selectedId, text);
      setDraft('');
      await reloadDetail(selectedId);
    } catch (e) {
      setError(errorMessage(e, 'Your message could not be sent.'));
    } finally {
      setSending(false);
    }
  }

  async function addDocument() {
    if (!selectedId || !docUrl.trim() || !docName.trim() || docSaving) return;
    setDocSaving(true);
    setDocError(null);
    try {
      await api.addDealRoomDocument(selectedId, {
        document_type: docType,
        file_url: docUrl.trim(),
        file_name: docName.trim(),
      });
      setDocFormOpen(false);
      setDocUrl('');
      setDocName('');
      await reloadDetail(selectedId);
    } catch (e) {
      setDocError(errorMessage(e, 'The document was not attached.'));
    } finally {
      setDocSaving(false);
    }
  }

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
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
            Deal-room workflow
          </span>
          <span className="text-xs text-[#5C615D]">Milestones • documents • participants</span>
        </div>
        <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">Deal Room &amp; Milestones</h2>
        <p className="text-sm text-[#5C615D]">
          Workspace-scoped records for milestones, documents and participants. Teyrano is not an escrow or payment service.
        </p>
      </div>

      {error && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error} — showing nothing rather than placeholder data.</span>
        </div>
      )}

      {listLoading && <div className="text-xs text-[#5C615D]">Loading your deal rooms…</div>}

      {!listLoading && !error && rooms.length === 0 && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
          <Lock className="w-6 h-6 text-[#5C615D] mx-auto" />
          <h3 className="text-sm font-bold text-[#4A4F4C]">No deal rooms yet</h3>
          <p className="text-xs text-[#5C615D] max-w-md mx-auto">
            Deal rooms are workspace records for authorized transaction workflows; this screen does not submit offers
            or payments. Rooms are visible only to their buyer, seller and invited participants.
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
                  ? 'bg-[#0E7A55] text-white border-[#0E7A55] shadow-md shadow-[#0E7A55]/10'
                  : 'bg-[#F7F6F3] text-[#4A4F4C] border-[#E8E6E1] hover:border-[#AFD5C6]'
              }`}
            >
              #{r.id.slice(0, 8)} • {humanize(r.current_stage)}
            </button>
          ))}
        </div>
      )}

      {detailLoading && !detail && <div className="text-xs text-[#5C615D]">Loading deal room…</div>}

      {detail && (
        <>
          {/* Top Banner */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-lg space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
                    Deal Room #{detail.id.slice(0, 8)}
                  </span>
                  <span className="text-xs text-[#5C615D]">Stage: {humanize(detail.current_stage)}</span>
                  {!detail.is_active && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F7F6F3] text-[#4A4F4C] font-bold uppercase">
                      Closed
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
                  Transaction Room · Listing {detail.listing_id.slice(0, 8)}
                </h2>
                <p className="text-xs text-[#5C615D]">
                  Buyer: {buyerName || detail.buyer_id.slice(0, 8)} • Seller: {sellerName || detail.seller_id.slice(0, 8)}
                </p>
              </div>

              <div className="flex items-center space-x-4 bg-[#F7F6F3] p-3 rounded-2xl border border-[#E8E6E1]">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Agreed Deal Value</span>
                  <span className="text-xl font-extrabold text-[#1D1F1E]">
                    {formatMoney(detail.agreed_price, detail.currency)}
                  </span>
                </div>
                <div className="border-l border-[#E8E6E1] pl-4">
                  <span className="text-[10px] uppercase font-bold text-[#0E7A55] block">Deposit amount (recorded)</span>
                  <span className="text-sm font-bold text-[#0A6346]">
                    {formatMoney(detail.earnest_money_amount, detail.currency)}
                  </span>
                  <span className="block text-[10px] text-[#5C615D]">
                    {detail.earnest_money_status ? humanize(detail.earnest_money_status) : 'Not recorded'}
                  </span>
                  <button
                    onClick={() => setActiveTab('escrow')}
                    className="mt-1 text-[11px] font-bold text-[#0E7A55] hover:text-[#0A6346] underline flex items-center space-x-1"
                  >
                    <span>View milestone records</span>
                  </button>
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
                          ? 'bg-[#E5F3EC]/40 border-[#AFD5C6] text-[#0A6346]'
                          : status === 'active'
                          ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] shadow-lg shadow-[#0E7A55]/10'
                          : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                      }`}
                    >
                      {STAGE_LABEL[stage]}
                    </div>
                  );
                })}
              </div>
              {detail.current_stage === 'cancelled' || detail.current_stage === 'disputed' ? (
                <div className="mt-2 flex items-center space-x-1.5 text-[11px] text-[#C03A2B]">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>This room is {humanize(detail.current_stage)} — stage gates are frozen.</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Participants Bar */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-md">
            <span className="text-xs text-[#5C615D] font-medium">
              Deal Participants ({detail.participants.length}):
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {detail.participants.length === 0 && (
                <span className="text-[11px] text-[#5C615D]">No participants recorded</span>
              )}
              {detail.participants.map((p) => (
                <div
                  key={p.id}
                  className="px-2.5 py-1 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-xs font-medium flex items-center space-x-1.5 text-[#4A4F4C]"
                >
                  <UserCheck className="w-3 h-3" />
                  <span>
                    <strong className="text-[#1D1F1E]">{p.role}:</strong> {p.user?.name || p.user_id.slice(0, 8)}
                  </span>
                </div>
              ))}
              {detail.escrow_partner && (
                <div className="px-2.5 py-1 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-xs font-medium flex items-center space-x-1.5 text-[#4A4F4C]">
                  <span>
                    <strong>Partner name recorded (unverified):</strong> {detail.escrow_partner}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Sub-view Switcher Tabs */}
          <div className="flex items-center space-x-2 border-b border-[#E8E6E1] pb-2 overflow-x-auto">
            {(['escrow', 'milestones', 'documents', 'chat'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`py-2 px-4 rounded-xl text-xs font-semibold capitalize whitespace-nowrap transition-all ${
                  activeTab === t
                    ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                    : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
                }`}
              >
                {t === 'escrow'
                  ? 'Milestone Tracker'
                  : t === 'milestones'
                  ? 'Transaction Milestones'
                  : t === 'documents'
                  ? 'Document Vault'
                  : 'Deal Room Audit Feed'}
              </button>
            ))}
          </div>

          {/* View Content */}
          {activeTab === 'escrow' && (
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-xl space-y-6">
              {/* Provider status: this surface records user statements only. */}
              <div className="p-4 rounded-2xl bg-[#FDF2E2] border border-[#E8D4AE] flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-[#9A5B00] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-[#9A5B00] uppercase tracking-wider">
                    Record-only tracker · no payment or escrow provider connected
                  </h4>
                  <p className="text-xs text-[#1D1F1E]">
                    {escrowTracker?.custody_disclaimer ||
                      'Teyrano does not hold or move customer funds. No payment gateway or escrow provider is connected. This workspace stores manually recorded milestone statements; they are not payment confirmation, proof of custody, or independent registry verification.'}
                  </p>
                </div>
              </div>

              {escrowError && (
                <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{escrowError}</span>
                </div>
              )}

              {attestError && (
                <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{attestError}</span>
                </div>
              )}

              {escrowLoading && !escrowTracker && (
                <div className="text-xs text-[#5C615D] py-6 text-center">Loading milestone records…</div>
              )}

              {escrowTracker && (
                <>
                  {/* Partner fields are only user-supplied records, never a trust certificate. */}
                  <div className="bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-[#5C615D]">Partner information</span>
                      <p className="text-xs font-semibold text-[#1D1F1E]">
                        {escrowTracker.escrow_partner
                          ? `Name entered for this deal: ${escrowTracker.escrow_partner}`
                          : 'No partner name recorded'}
                      </p>
                      <p className="text-[11px] text-[#5C615D]">
                        Partner identity, licence and any supplied reference are not verified by Teyrano.
                        {escrowTracker.escrow_reference ? ` Reference entered: ${escrowTracker.escrow_reference}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center space-x-4 border-t md:border-t-0 md:border-l border-[#E8E6E1] pt-3 md:pt-0 md:pl-4">
                      <div>
                          <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Milestone records</span>
                          <span className="text-base font-extrabold text-[#0A6346]">
                          {escrowTracker.completed_count} / {escrowTracker.total_count} recorded
                        </span>
                      </div>
                      <div className="border-l border-[#E8E6E1] pl-4">
                        <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Deposit amount (recorded)</span>
                        <span className="text-base font-extrabold text-[#1D1F1E]">
                          {formatMoney(escrowTracker.earnest_money_amount, escrowTracker.currency)}
                        </span>
                        <span className="text-[10px] text-[#5C615D] block">
                          Status: {escrowTracker.earnest_money_status ? humanize(escrowTracker.earnest_money_status) : 'Not recorded'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 5-Step Stepper */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C615D]">
                      Milestone record sequence · statements are not independently verified
                    </h4>

                    {escrowTracker.milestones.map((m, idx) => {
                      const isDone = m.status === 'completed';
                      const isPending = m.status === 'pending';
                      const isBlocked = m.status === 'blocked';
                      return (
                        <div
                          key={m.id}
                          className={`p-4 rounded-2xl border transition-all ${
                            isDone
                              ? 'bg-[#E5F3EC]/20 border-[#AFD5C6]'
                              : isBlocked
                              ? 'bg-[#FBE9E6]/30 border-[#E7BDB7]'
                              : 'bg-[#F7F6F3] border-[#E8E6E1]'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div className="flex items-start space-x-3">
                              <div className="mt-0.5 shrink-0">
                                {isDone ? (
                                  <CheckCircle2 className="w-5 h-5 text-[#0A6346]" />
                                ) : (
                                  <div className="w-5 h-5 rounded-full border-2 border-[#AFD5C6] flex items-center justify-center text-[10px] font-bold text-[#0A6346]">
                                    {idx + 1}
                                  </div>
                                )}
                              </div>
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-bold text-sm text-[#1D1F1E]">{m.title}</span>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                      isDone
                                        ? 'bg-[#E5F3EC] text-[#0A6346]'
                                        : isBlocked
                                        ? 'bg-[#FBE9E6] text-[#C03A2B]'
                                        : 'bg-[#FFFFFF] text-[#5C615D] border border-[#E8E6E1]'
                                    }`}
                                  >
                                    {isDone ? 'Recorded' : humanize(m.status)}
                                  </span>
                                </div>
                                <p className="text-xs text-[#5C615D]">{m.description}</p>
                                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#5C615D]">
                                  {m.attested_by_role && (
                                    <span>
                                      Recorded by role: <strong className="text-[#4A4F4C]">{m.attested_by_role}</strong>
                                    </span>
                                  )}
                                  {m.partner_reference && (
                                    <span>
                                      Reference entered (not checked): <span className="font-mono text-[#4A4F4C]">{m.partner_reference}</span>
                                    </span>
                                  )}
                                  {m.completed_at && (
                                    <span>
                                      Recorded: <span className="text-[#4A4F4C]">{formatDateTime(m.completed_at)}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Buyer can record a statement; it does not initiate a payment. */}
                            {m.milestone_key === 'deposit_initiated' && isPending && (
                              <button
                                onClick={() => handleAttestMilestone('deposit_initiated')}
                                disabled={attestBusy}
                                className="sm:self-center px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all shrink-0"
                              >
                                {attestBusy ? 'Recording…' : 'Record deposit report'}
                              </button>
                            )}
                          </div>
                          {m.milestone_key === 'deposit_initiated' && isPending && (
                            <p className="mt-2 ml-8 text-[11px] text-[#5C615D]">
                              This records your statement only; it does not initiate or verify a payment.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'milestones' && (
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-5 shadow-xl space-y-3">
              {detail.milestones.length === 0 && (
                <div className="text-xs text-[#5C615D] text-center py-6">No milestones recorded yet.</div>
              )}
              {detail.milestones.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs transition-all ${
                    m.status === 'completed'
                      ? 'bg-[#E5F3EC]/20 border-[#AFD5C6] text-[#4A4F4C]'
                      : m.status === 'in_progress'
                      ? 'bg-[#E5F3EC]/30 border-[#AFD5C6] text-[#1D1F1E] shadow-md'
                      : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {m.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-[#0E7A55] shrink-0" />
                    ) : m.status === 'in_progress' ? (
                      <Clock className="w-5 h-5 text-[#0E7A55] animate-spin shrink-0" />
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-[#E8E6E1] shrink-0" />
                    )}
                    <div>
                      <h4 className="font-bold text-sm text-[#1D1F1E]">{m.title}</h4>
                      <span className="text-[11px] text-[#5C615D]">
                        {humanize(m.stage)} Phase •{' '}
                        {m.status === 'completed' ? formatDate(m.completed_at) : `Due ${formatDate(m.due_date)}`}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                      m.status === 'completed'
                        ? 'bg-[#E5F3EC] text-[#0A6346]'
                        : m.status === 'in_progress'
                        ? 'bg-[#E5F3EC] text-[#0A6346]'
                        : m.status === 'blocked'
                        ? 'bg-[#FBE9E6] text-[#C03A2B]'
                        : 'bg-[#F7F6F3] text-[#5C615D]'
                    }`}
                  >
                    {humanize(m.status)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
                <span className="text-xs text-[#5C615D] font-medium">Deal Document Vault</span>
                <button
                  onClick={() => { setDocError(null); setDocFormOpen((v) => !v); }}
                  className="py-1.5 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs flex items-center space-x-1.5 shadow-md"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Link Deed / NOC</span>
                </button>
              </div>

              {docFormOpen && (
                <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-2 text-xs">
                  <input
                    aria-label="Document name"
                    placeholder="File name (e.g. sale-draft.pdf)"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    className="w-full bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#1D1F1E]"
                  />
                  <input
                    aria-label="Document URL"
                    placeholder="https:// hosted-document-link"
                    value={docUrl}
                    onChange={(e) => setDocUrl(e.target.value)}
                    className="w-full bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#1D1F1E]"
                  />
                  <select
                    aria-label="Document type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full bg-[#FFFFFF] border border-[#E8E6E1] rounded-xl px-3 py-2 text-[#1D1F1E]"
                  >
                    <option value="contract">Contract</option>
                    <option value="sale_deed">Sale deed draft</option>
                    <option value="noc">Bank / society NOC</option>
                    <option value="other">Other</option>
                  </select>
                  <p className="text-[10px] text-[#5C615D]">
                    The room stores this link against your account. Direct file upload is not
                    wired yet: the document itself must already be hosted where you can open it.
                  </p>
                  {docError && (
                    <div className="p-2 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-[11px]">{docError}</div>
                  )}
                  <button
                    onClick={() => void addDocument()}
                    disabled={docSaving || !docUrl.trim() || !docName.trim()}
                    className="py-1.5 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs"
                  >
                    {docSaving ? 'Saving…' : 'Attach to deal room'}
                  </button>
                </div>
              )}

              <div className="space-y-2">
                {detail.documents.length === 0 && (
                  <div className="text-xs text-[#5C615D] text-center py-6">No documents uploaded yet.</div>
                )}
                {detail.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] flex items-center justify-between text-xs hover:border-[#AFD5C6] transition-colors"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <FileText className="w-5 h-5 text-[#0E7A55] shrink-0" />
                      <div className="min-w-0">
                        <h4 className="font-bold text-[#1D1F1E] flex items-center space-x-1.5 truncate">
                          <span className="truncate">{doc.file_name}</span>
                          {doc.is_confidential && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7] shrink-0">
                              Private
                            </span>
                          )}
                          {doc.requires_signature && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8] shrink-0">
                              Signature
                            </span>
                          )}
                        </h4>
                        <span className="text-[11px] text-[#5C615D]">
                          {humanize(doc.document_type)} • {formatBytes(doc.file_size)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                        {humanize(doc.status)}
                      </span>
                      <a
                        href={doc.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-[#F7F6F3] text-[#4A4F4C] hover:text-[#1D1F1E]"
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
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-5 shadow-xl space-y-4">
              <div className="space-y-3 text-xs">
                {detail.messages.length === 0 && (
                  <div className="text-xs text-[#5C615D] text-center py-6">No messages in this deal room yet.</div>
                )}
                {detail.messages.map((m) => (
                  <div key={m.id} className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <div className="flex items-center justify-between mb-1">
                      <strong className={m.is_ai_generated ? 'text-[#0A6346]' : 'text-[#0F766E]'}>
                        {m.sender?.name || (m.is_ai_generated ? 'AI Assistant' : 'System')}
                        {m.is_ai_generated && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.2 rounded bg-[#E5F3EC] border border-[#AFD5C6]">
                            AI
                          </span>
                        )}
                      </strong>
                      <span className="text-[10px] text-[#5C615D]">{formatDateTime(m.created_at)}</span>
                    </div>
                    <p className="text-[#4A4F4C] whitespace-pre-wrap">{m.content}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center space-x-2 pt-2 border-t border-[#E8E6E1]">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  disabled={sending}
                  aria-label="Message this deal room"
                  placeholder="Message the buyer, seller and participants…"
                  className="flex-1 bg-[#FFFFFF] border border-[#D4D0C7] rounded-xl px-3 py-2 text-xs text-[#1D1F1E] placeholder:text-[#5C615D] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => void sendMessage()}
                  disabled={sending || draft.trim().length === 0}
                  aria-label="Send message"
                  className="p-2 rounded-xl bg-[#0E7A55] text-white hover:bg-[#0A6346] disabled:opacity-50 disabled:cursor-not-allowed"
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

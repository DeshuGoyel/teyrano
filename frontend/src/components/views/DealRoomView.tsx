import React, { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Upload,
  UserCheck,
  Send,
  Handshake,
  Landmark,
  Lock,
  Download,
  Scale,
  RefreshCw,
  FileCheck,
  PenTool,
  Key,
  TrendingUp,
  Plane,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import { useApp } from '../../context/AppContext';
import { TourismPermitDesk, MortgageRefinancingDesk } from './deal-room/TourismAndRefinancingDesks';
import { humanize, formatMoney, formatBytes, formatDate, formatDateTime } from './deal-room/dealRoomFormatters';
import { RepatriationDeskTab } from './deal-room/RepatriationDeskTab';
import { SuccessionDeskTab } from './deal-room/SuccessionDeskTab';
import { PassportDeskTab } from './deal-room/PassportDeskTab';
import { ConveyancingDeskTab, ConveyanceRequestItem } from './deal-room/ConveyancingDeskTab';
import { ClosingDeskTab } from './deal-room/ClosingDeskTab';
import { PossessionDeskTab } from './deal-room/PossessionDeskTab';
import { AssetManagementDeskTab } from './deal-room/AssetManagementDeskTab';
import { OffersDeskTab, OfferItem } from './deal-room/OffersDeskTab';
import { EscrowDeskTab } from './deal-room/EscrowDeskTab';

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
  offer_id?: string | null;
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

export const DealRoomView: React.FC = () => {
  const { user } = useApp();
  const [activeTab, setActiveTab] = useState<'offers' | 'escrow' | 'milestones' | 'conveyancing' | 'documents' | 'chat' | 'closing' | 'possession' | 'asset_management' | 'repatriation' | 'succession' | 'passport' | 'tourism' | 'refinancing'>('escrow');
  const [journeyMode, setJourneyMode] = useState<'all' | 'guided'>('all');
  const [showSpecialistDesks, setShowSpecialistDesks] = useState(true);
  const [rooms, setRooms] = useState<DealRoom[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<DealRoomDetail | null>(null);
  const [_listLoading, setListLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  // Offers state (Option 1)
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [offersError, setOffersError] = useState<string | null>(null);
  // Conveyancing state (Option 2)
  const [conveyanceRequests, setConveyanceRequests] = useState<ConveyanceRequestItem[]>([]);
  const [conveyanceLoading, setConveyanceLoading] = useState(false);
  const [conveyanceError, setConveyanceError] = useState<string | null>(null);
  // Deal document linking
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [docUrl, setDocUrl] = useState('');
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('contract');
  const [docSaving, setDocSaving] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  const loadOffers = useCallback(async () => {
    setOffersLoading(true);
    setOffersError(null);
    try {
      const data = await api.getMyOffers();
      setOffers(Array.isArray(data) ? (data as OfferItem[]) : []);
    } catch (err) {
      setOffersError(errorMessage(err, 'Could not load offers.'));
    } finally {
      setOffersLoading(false);
    }
  }, []);

  const loadConveyance = useCallback(async () => {
    setConveyanceLoading(true);
    setConveyanceError(null);
    try {
      const data = await api.getConveyanceRequests();
      setConveyanceRequests(Array.isArray(data) ? (data as ConveyanceRequestItem[]) : []);
    } catch (err) {
      setConveyanceError(errorMessage(err, 'Could not load conveyancing desk requests.'));
    } finally {
      setConveyanceLoading(false);
    }
  }, []);

  const loadRooms = useCallback(async (): Promise<DealRoom[]> => {
    try {
      const list = await api.getDealRooms();
      const deals = list as DealRoom[];
      setRooms(deals);
      if (deals.length > 0 && deals[0]) {
        const firstId = deals[0].id;
        setSelectedId((prev) => prev || firstId);
      }
      return deals;
    } catch (e) {
      setError(errorMessage(e, 'Could not load deal rooms from the server.'));
      return [];
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
    loadOffers();
    loadConveyance();
  }, [loadRooms, loadOffers, loadConveyance]);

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

  const guidedStageTabs: Record<string, string[]> = {
    offer: ['offers', 'conveyancing', 'escrow', 'documents', 'chat'],
    due_diligence: ['offers', 'conveyancing', 'escrow', 'documents', 'chat'],
    deposit: ['escrow', 'conveyancing', 'milestones', 'documents', 'chat'],
    escrow: ['escrow', 'conveyancing', 'milestones', 'documents', 'chat'],
    closing: ['closing', 'conveyancing', 'escrow', 'documents', 'passport'],
    registration: ['closing', 'conveyancing', 'escrow', 'documents', 'passport'],
    handover: ['possession', 'asset_management', 'repatriation', 'succession', 'passport'],
    possession: ['possession', 'asset_management', 'repatriation', 'succession', 'passport'],
    completed: ['possession', 'asset_management', 'repatriation', 'succession', 'passport', 'tourism', 'refinancing'],
  };

  const recommendedTabForStage = (stage?: string): typeof activeTab => {
    const s = (stage || '').toLowerCase();
    if (s === 'offer' || s === 'due_diligence') return 'conveyancing';
    if (s === 'deposit' || s === 'escrow') return 'escrow';
    if (s === 'closing' || s === 'registration') return 'closing';
    if (s === 'handover' || s === 'possession' || s === 'completed') return 'possession';
    return 'escrow';
  };

  const isTabVisibleInJourney = (tabKey: string) => {
    if (journeyMode === 'all' || !detail) return true;
    const allowed = guidedStageTabs[detail.current_stage.toLowerCase()];
    if (!allowed) return true;
    return allowed.includes(tabKey) || activeTab === tabKey;
  };

  const buyerName = detail?.participants.find((p) => p.user?.id === detail.buyer_id)?.user?.name;
  const sellerName = detail?.participants.find((p) => p.user?.id === detail.seller_id)?.user?.name;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
              Transaction Desk
            </span>
          </div>
          <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">
            Deal Room &amp; Milestones
          </h2>
          <p className="text-sm text-[#5C615D]">
            Manage formal digital offers, licensed partner escrow, and independent conveyancing in one workspace.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => {
              loadRooms();
              loadOffers();
              loadConveyance();
            }}
            className="p-2 rounded-xl border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3] text-xs font-semibold flex items-center space-x-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${offersLoading || conveyanceLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Desk</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error} — showing nothing rather than placeholder data.</span>
        </div>
      )}

      {/* Guided Stage-Aware Buyer Journey Bar (360px responsive) */}
      {detail && (
        <div
          data-testid="guided-buyer-journey-bar"
          className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                  Guided Stage: {humanize(detail.current_stage)}
                </span>
                <span className="text-xs font-semibold text-[#1D1F1E]">
                  5-Step Cross-Border Transaction Flow
                </span>
              </div>
              <p className="text-[11px] text-[#5C615D]">
                {journeyMode === 'guided'
                  ? 'Showing only desks relevant to your active stage. Switch to All Desks anytime.'
                  : 'Follow Steps 1–5 below, or focus your active stage to hide post-closing specialist desks.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="jump-recommended-desk-btn"
                onClick={() => setActiveTab(recommendedTabForStage(detail.current_stage))}
                className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55]/30"
              >
                Go to Stage Desk
              </button>
              <button
                type="button"
                data-testid="toggle-guided-journey-btn"
                onClick={() => {
                  const next = journeyMode === 'all' ? 'guided' : 'all';
                  setJourneyMode(next);
                  setShowSpecialistDesks(next === 'all');
                }}
                className="px-3 py-1.5 rounded-xl border border-[#D4D0C7] bg-[#F7F6F3] hover:bg-[#ECEAE4] text-[#1D1F1E] text-xs font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55]/30"
              >
                {journeyMode === 'guided' ? 'Show All 14 Desks' : 'Focus Current Stage'}
              </button>
              <button
                type="button"
                data-testid="toggle-specialist-desks-btn"
                onClick={() => setShowSpecialistDesks((s) => !s)}
                className="px-3 py-1.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] text-xs font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55]/30"
              >
                {showSpecialistDesks ? 'Hide Specialist Desks' : 'Show Specialist Desks'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-[#E8E6E1]">
            {(
              [
                { step: '1. Offer', tab: 'offers' },
                { step: '2. Title & Legal', tab: 'conveyancing' },
                { step: '3. Escrow & FX', tab: 'escrow' },
                { step: '4. Closing', tab: 'closing' },
                { step: '5. Handover', tab: 'possession' },
              ] as const
            ).map((s) => (
              <button
                key={s.tab}
                type="button"
                onClick={() => setActiveTab(s.tab)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold text-left border transition-colors ${
                  activeTab === s.tab
                    ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                    : 'bg-[#F7F6F3] text-[#5C615D] border-[#E8E6E1] hover:text-[#1D1F1E]'
                }`}
              >
                {s.step}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Top Level Desk Switcher Tabs */}
      <div className="flex items-center space-x-2 border-b border-[#E8E6E1] pb-2 overflow-x-auto">
        {isTabVisibleInJourney('offers') && (
        <button
          onClick={() => setActiveTab('offers')}
          className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
            activeTab === 'offers'
              ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
              : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
          }`}
        >
          <Handshake className="w-3.5 h-3.5" />
          <span>Offers &amp; Negotiation ({offers.length})</span>
        </button>
        )}
        {isTabVisibleInJourney('escrow') && (
        <button
          type="button"
          data-testid="tab-escrow"
          onClick={() => setActiveTab('escrow')}
          aria-label="Milestone Tracker"
          className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
            activeTab === 'escrow'
              ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
              : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Escrow Milestone Tracker</span>
        </button>
        )}
        {isTabVisibleInJourney('conveyancing') && (
        <button
          type="button"
          data-testid="tab-conveyancing"
          onClick={() => setActiveTab('conveyancing')}
          aria-label="Legal & Title Desk"
          className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
            activeTab === 'conveyancing'
              ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
              : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Legal &amp; Title Desk ({conveyanceRequests.length})</span>
        </button>
        )}
        {detail && (
          <>
            {isTabVisibleInJourney('milestones') && (
            <button
              onClick={() => setActiveTab('milestones')}
              aria-label="Transaction Milestones"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'milestones'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Stage Milestones &amp; Checklist</span>
            </button>
            )}
            {isTabVisibleInJourney('documents') && (
            <button
              onClick={() => setActiveTab('documents')}
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'documents'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Documents ({detail.documents.length})</span>
            </button>
            )}
            {isTabVisibleInJourney('chat') && (
            <button
              onClick={() => setActiveTab('chat')}
              aria-label="Deal Room Audit Feed"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'chat'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Deal Room Audit Feed</span>
            </button>
            )}
            {isTabVisibleInJourney('closing') && (
            <button
              type="button"
              data-testid="tab-closing"
              onClick={() => setActiveTab('closing')}
              aria-label="Closing & Deeds"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'closing'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Closing Deeds &amp; Notary</span>
            </button>
            )}
            {isTabVisibleInJourney('possession') && (
            <button
              type="button"
              data-testid="tab-possession"
              onClick={() => setActiveTab('possession')}
              aria-label="Possession & Handover"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'possession'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>Possession &amp; Handover Desk</span>
            </button>
            )}
            {isTabVisibleInJourney('asset_management') && (
            <button
              type="button"
              data-testid="tab-asset-management"
              onClick={() => setActiveTab('asset_management')}
              aria-label="Rental Yield & Asset Desk"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'asset_management'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Rental Yield &amp; Asset Desk</span>
            </button>
            )}
            {isTabVisibleInJourney('repatriation') && (
            <button
              type="button"
              data-testid="tab-repatriation"
              onClick={() => setActiveTab('repatriation')}
              aria-label="Repatriation & Tax Desk"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'repatriation'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Repatriation &amp; Tax Desk</span>
            </button>
            )}
            {isTabVisibleInJourney('succession') && (
            <button
              type="button"
              data-testid="tab-succession"
              onClick={() => setActiveTab('succession')}
              aria-label="Estate & Succession Desk"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'succession'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Estate &amp; Succession Desk</span>
            </button>
            )}
            {isTabVisibleInJourney('passport') && (
            <button
              onClick={() => setActiveTab('passport')}
              aria-label="Digital Property Passport & Master Dossier"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'passport'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Digital Property Passport</span>
            </button>
            )}
            {isTabVisibleInJourney('tourism') && (
            <button
              onClick={() => setActiveTab('tourism')}
              aria-label="Holiday Home & Tourism Permit Desk"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'tourism'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>Tourism Permit Desk</span>
            </button>
            )}
            {isTabVisibleInJourney('refinancing') && (
            <button
              onClick={() => setActiveTab('refinancing')}
              aria-label="Mortgage Refinancing Desk"
              className={`py-2 px-4 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                activeTab === 'refinancing'
                  ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                  : 'text-[#5C615D] hover:text-[#4A4F4C] hover:bg-[#F7F6F3]'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refinancing Desk</span>
            </button>
            )}
          </>
        )}
      </div>

      {/* -------------------- TAB 1: OFFERS & NEGOTIATION -------------------- */}
      {activeTab === 'offers' && (
        <OffersDeskTab
          dealRoomId={selectedId}
          agreedPrice={detail?.agreed_price}
          userId={user?.id}
          offers={offers}
          offersLoading={offersLoading}
          offersError={offersError}
          rooms={rooms}
          onReloadOffers={loadOffers}
          onReloadRooms={loadRooms}
          onSelectRoom={setSelectedId}
          onOpenEscrowTab={() => setActiveTab('escrow')}
          onError={setError}
        />
      )}

      {/* -------------------- TAB 2: LEGAL & TITLE SEARCH DESK (Option 2) -------------------- */}
      {activeTab === 'conveyancing' && (
        <ConveyancingDeskTab
          dealRoomId={selectedId}
          listingId={detail?.listing_id || (offers[0]?.listing_id ?? '')}
          showSpecialistDesks={showSpecialistDesks}
          onExpandSpecialistDesks={() => setShowSpecialistDesks(true)}
          conveyanceRequests={conveyanceRequests}
          conveyanceLoading={conveyanceLoading}
          conveyanceError={conveyanceError}
          onReloadConveyance={loadConveyance}
        />
      )}

      {/* -------------------- DEAL ROOM COMMON (ROOM SWITCHER + TOP BANNER + PARTICIPANTS) -------------------- */}
      {['escrow', 'milestones', 'documents', 'chat'].includes(activeTab) && (
        <div className="space-y-4">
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

          {rooms.length === 0 && !detail && (
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
              <Lock className="w-6 h-6 text-[#5C615D] mx-auto" />
              <h3 className="text-sm font-bold text-[#4A4F4C]">No active deal rooms opened</h3>
              <p className="text-xs text-[#5C615D] max-w-md mx-auto">
                Once a seller accepts a buyer&apos;s digital offer, this space opens the 5-stage licensed escrow schedule.
              </p>
            </div>
          )}

          {detail && (
            <div className="space-y-4">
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
                  <span className="text-[10px] uppercase font-bold text-[#0E7A55] block">Earnest Money</span>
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
                    <span>View Escrow Tracker</span>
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
                <div className="px-2.5 py-1 rounded-xl border border-[#AFD5C6] bg-[#E5F3EC] text-xs font-medium flex items-center space-x-1.5 text-[#0A6346]">
                  <ShieldCheck className="w-3 h-3" />
                  <span>
                    <strong>Escrow:</strong> {detail.escrow_partner}
                  </span>
                </div>
              )}
            </div>
          </div>

            </div>
          )}
        </div>
      )}

      {/* -------------------- TAB 3: MILESTONE TRACKER (ESCROW) -------------------- */}
      {activeTab === 'escrow' && (
        <EscrowDeskTab
          dealRoomId={selectedId}
          agreedPrice={detail?.agreed_price}
          currency={detail?.currency}
          earnestMoneyAmount={detail?.earnest_money_amount}
          showSpecialistDesks={showSpecialistDesks}
          onExpandSpecialistDesks={() => setShowSpecialistDesks(true)}
          onReloadDetail={() => (selectedId ? reloadDetail(selectedId) : Promise.resolve())}
        />
      )}

      {/* -------------------- TAB 4: MILESTONES -------------------- */}
      {activeTab === 'milestones' && detail && (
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
                {detail?.documents?.length === 0 && (
                  <div className="text-xs text-[#5C615D] text-center py-6">No documents uploaded yet.</div>
                )}
                {(detail?.documents ?? []).map((doc) => (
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
                {detail?.messages?.length === 0 && (
                  <div className="text-xs text-[#5C615D] text-center py-6">No messages in this deal room yet.</div>
                )}
                {(detail?.messages ?? []).map((m) => (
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

      {/* -------------------- TAB 7: CLOSING DEEDS & NOTARY DESK -------------------- */}
      {activeTab === 'closing' && (
        <ClosingDeskTab
          dealRoomId={selectedId}
          agreedPrice={detail?.agreed_price}
          userId={user?.id}
          userEmail={user?.email}
          showSpecialistDesks={showSpecialistDesks}
          onExpandSpecialistDesks={() => setShowSpecialistDesks(true)}
        />
      )}

      {/* -------------------- TAB 8: POSSESSION & HANDOVER DESK (S46) -------------------- */}
      {activeTab === 'possession' && (
        <PossessionDeskTab
          dealRoomId={selectedId}
          showSpecialistDesks={showSpecialistDesks}
          onExpandSpecialistDesks={() => setShowSpecialistDesks(true)}
          onReloadDetail={() => (selectedId ? reloadDetail(selectedId) : Promise.resolve())}
        />
      )}

      {/* -------------------- TAB 9: RENTAL YIELD & NRI ASSET DESK (S47) -------------------- */}
      {activeTab === 'asset_management' && <AssetManagementDeskTab dealRoomId={selectedId} />}

      {/* -------------------- TAB 10: REPATRIATION & CAPITAL GAINS TAX DESK (S48) -------------------- */}
      {activeTab === 'repatriation' && <RepatriationDeskTab dealRoomId={selectedId} />}

      {/* -------------------- TAB 11: CROSS-BORDER ESTATE SUCCESSION & WILL REGISTRATION DESK (S49) -------------------- */}
      {activeTab === 'succession' && <SuccessionDeskTab dealRoomId={selectedId} />}

      {/* -------------------- TAB 12: DIGITAL PROPERTY PASSPORT (S50) -------------------- */}
      {activeTab === 'passport' && <PassportDeskTab dealRoomId={selectedId} />}

      {/* S69: Tourism Permit Desk tab */}
      {activeTab === 'tourism' && <TourismPermitDesk dealRoomId={selectedId} />}

      {/* S70: Mortgage Refinancing Desk tab */}
      {activeTab === 'refinancing' && <MortgageRefinancingDesk dealRoomId={selectedId} />}
    </div>
  );
};

import React, { useEffect, useState, useCallback } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import { useApp } from '../../context/AppContext';
import { TourismPermitDesk, MortgageRefinancingDesk } from './deal-room/TourismAndRefinancingDesks';
import { humanize } from './deal-room/dealRoomFormatters';
import { RepatriationDeskTab } from './deal-room/RepatriationDeskTab';
import { SuccessionDeskTab } from './deal-room/SuccessionDeskTab';
import { PassportDeskTab } from './deal-room/PassportDeskTab';
import { ConveyancingDeskTab, ConveyanceRequestItem } from './deal-room/ConveyancingDeskTab';
import { ClosingDeskTab } from './deal-room/ClosingDeskTab';
import { PossessionDeskTab } from './deal-room/PossessionDeskTab';
import { AssetManagementDeskTab } from './deal-room/AssetManagementDeskTab';
import { OffersDeskTab, OfferItem } from './deal-room/OffersDeskTab';
import { EscrowDeskTab } from './deal-room/EscrowDeskTab';
import { DealRoomCommonBanner, DealRoomCoreTabs, DealRoomDeskTabs } from './deal-room/DealRoomHeaderAndCoreTabs';
import { DealRoom, DealRoomDetail, DealRoomTab, STAGE_ORDER } from './deal-room/DealRoomTypes';

export const DealRoomView: React.FC = () => {
  const { user } = useApp();
  const [activeTab, setActiveTab] = useState<DealRoomTab>('escrow');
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
      <DealRoomDeskTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        offersCount={offers.length}
        conveyanceCount={conveyanceRequests.length}
        detail={detail}
        isTabVisibleInJourney={isTabVisibleInJourney}
      />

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
        <DealRoomCommonBanner
          rooms={rooms}
          selectedId={selectedId}
          setSelectedId={setSelectedId}
          detail={detail}
          detailLoading={detailLoading}
          buyerName={buyerName}
          sellerName={sellerName}
          currentIndex={currentIndex}
          onViewEscrow={() => setActiveTab('escrow')}
        />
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

      {/* -------------------- TABS 4, 5, 6: MILESTONES, DOCUMENTS, CHAT -------------------- */}
      <DealRoomCoreTabs
        activeTab={activeTab}
        detail={detail}
        docFormOpen={docFormOpen}
        setDocFormOpen={setDocFormOpen}
        docName={docName}
        setDocName={setDocName}
        docUrl={docUrl}
        setDocUrl={setDocUrl}
        docType={docType}
        setDocType={setDocType}
        docSaving={docSaving}
        docError={docError}
        setDocError={setDocError}
        onAddDocument={addDocument}
        draft={draft}
        setDraft={setDraft}
        sending={sending}
        onSendMessage={sendMessage}
      />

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

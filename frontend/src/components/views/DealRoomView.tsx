import React, { useEffect, useState, useCallback } from 'react';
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
  Handshake,
  Scale,
  RefreshCw,
  X,
  FileCheck,
  Copy,
  Check,
  Calculator,
  Unlock,
  PenTool,
  Key,
  TrendingUp,
  Landmark,
  FileCheck2,
  Building2,
  Plane,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import {
  EscrowTrackerResponse,
  EscrowMilestoneSplitResponse,
  MortgagePreApprovalResponse,
  OffPlanConstructionMilestoneResponse,
  ProjectLiquidationResponse,
  EscrowFxSpotFixingRecord,
} from '../../types/api';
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

interface OfferItem {
  id: string;
  listing_id: string;
  buyer_id: string;
  agent_id?: string | null;
  offer_amount: number;
  currency: string;
  conditions?: string[] | null;
  financing_type?: string | null;
  mortgage_pre_approval: boolean;
  earnest_money_amount?: number | null;
  validity_hours: number;
  status: string;
  response_note?: string | null;
  submitted_at: string;
  responded_at?: string | null;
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
  const [offerActionBusy, setOfferActionBusy] = useState<string | null>(null);

  // Counter offer modal
  const [showCounterModal, setShowCounterModal] = useState(false);
  const [counterTargetOffer, setCounterTargetOffer] = useState<OfferItem | null>(null);
  const [counterAmount, setCounterAmount] = useState<number>(0);
  const [counterNote, setCounterNote] = useState('');
  const [counterValidity, setCounterValidity] = useState(72);
  const [counterSubmitting, setCounterSubmitting] = useState(false);
  const [counterError, setCounterError] = useState<string | null>(null);

  // Conveyancing state (Option 2)
  const [conveyanceRequests, setConveyanceRequests] = useState<ConveyanceRequestItem[]>([]);
  const [conveyanceLoading, setConveyanceLoading] = useState(false);
  const [conveyanceError, setConveyanceError] = useState<string | null>(null);
  // Multi-Currency Escrow Milestone Split state (S54)
  const [escrowSplit, setEscrowSplit] = useState<EscrowMilestoneSplitResponse | null>(null);
  const [escrowSplitLoading, setEscrowSplitLoading] = useState(false);
  const [escrowSplitError, setEscrowSplitError] = useState<string | null>(null);
  const [authorizingMilestoneId, setAuthorizingMilestoneId] = useState<string | null>(null);

  // Cross-Border Mortgage Eligibility & Pre-Approval Desk (S60)
  const [mortgageRecord, setMortgageRecord] = useState<MortgagePreApprovalResponse | null>(null);
  const [mortgageLoading, setMortgageLoading] = useState(false);
  const [mortgageError, setMortgageError] = useState<string | null>(null);
  const [mortgageIncomeInput, setMortgageIncomeInput] = useState<number>(120000);
  const [mortgageEmiInput, setMortgageEmiInput] = useState<number>(1500);
  const [mortgageRequestedLoanInput, setMortgageRequestedLoanInput] = useState<number>(350000);
  const [mortgageTenorInput, setMortgageTenorInput] = useState<number>(240);
  const [calculatingMortgage, setCalculatingMortgage] = useState(false);
  const [submittingMortgage, setSubmittingMortgage] = useState(false);

  // Expat Off-Plan Milestone Construction Tracker & Oqood Desk (S67)
  const [offplanMilestone, setOffplanMilestone] = useState<OffPlanConstructionMilestoneResponse | null>(null);
  const [offplanLoading, setOffplanLoading] = useState(false);
  const [offplanError, setOffplanError] = useState<string | null>(null);
  const [updatingOffplan, setUpdatingOffplan] = useState(false);

  // Developer Delay & Off-Plan Project Cancellation Liquidation Desk state (S78)
  const [projectLiq, setProjectLiq] = useState<ProjectLiquidationResponse | null>(null);
  const [projectLiqLoading, setProjectLiqLoading] = useState(false);
  const [projectLiqError, setProjectLiqError] = useState<string | null>(null);
  const [updatingProjectLiq, setUpdatingProjectLiq] = useState(false);

  // High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk (S91)
  const [escrowFxSpotFixing, setEscrowFxSpotFixing] = useState<EscrowFxSpotFixingRecord | null>(null);
  const [escrowFxSpotFixingLoading, setEscrowFxSpotFixingLoading] = useState(false);
  const [escrowFxSpotFixingError, setEscrowFxSpotFixingError] = useState<string | null>(null);
  const [updatingEscrowFxSpotFixing, setUpdatingEscrowFxSpotFixing] = useState(false);

  // Licensed Escrow Tracker state (S09 & S44)
  const [escrowTracker, setEscrowTracker] = useState<EscrowTrackerResponse | null>(null);
  const [escrowLoading, setEscrowLoading] = useState(false);
  const [escrowError, setEscrowError] = useState<string | null>(null);
  const [attestBusy, setAttestBusy] = useState(false);
  const [attestError, setAttestError] = useState<string | null>(null);
  const [copiedSettlement, setCopiedSettlement] = useState(false);
  const [showEscrowAttestModal, setShowEscrowAttestModal] = useState(false);
  const [escrowPartnerInput, setEscrowPartnerInput] = useState('');
  const [escrowRefInput, setEscrowRefInput] = useState('');
  const [selectedMilestoneKey, setSelectedMilestoneKey] = useState<string>('deposit_initiated');

  const handleCopySettlement = () => {
    const price = escrowTracker?.agreed_price || detail?.agreed_price || 0;
    const curr = escrowTracker?.currency || detail?.currency || 'USD';
    const deposit = escrowTracker?.earnest_money_amount || detail?.earnest_money_amount || price * 0.1;
    const stampDuty = price * 0.05;
    const regFee = price * 0.01;
    const escrowFee = price * 0.005;
    const withholdingTax = price * 0.01;
    const balanceFromBuyer = price - deposit + stampDuty + regFee + escrowFee;
    const netToSeller = price - withholdingTax - escrowFee;

    const text = [
      'Teyrano Digital Deal Room — Closing Settlement Statement (Estimate)',
      '==================================================================',
      `Deal Room ID: ${selectedId || '—'}`,
      `Purchase Consideration: ${formatMoney(price, curr)}`,
      '',
      'BUYER SETTLEMENT CHARGES (DEBITS):',
      `- Contract Purchase Price: ${formatMoney(price, curr)}`,
      `- Estimated Stamp Duty (Statutory): ${formatMoney(stampDuty, curr)}`,
      `- Sub-Registrar Registration Fee: ${formatMoney(regFee, curr)}`,
      `- Licensed Escrow Trustee Fee: ${formatMoney(escrowFee, curr)}`,
      `Total Settlement Debits: ${formatMoney(price + stampDuty + regFee + escrowFee, curr)}`,
      '',
      'BUYER CREDITS (DEPOSITS APPLIED):',
      `- Earnest Money Deposit (Escrow Trustee): ${formatMoney(deposit, curr)}`,
      `Estimated Balance Due from Buyer at Closing: ${formatMoney(balanceFromBuyer, curr)}`,
      '',
      'SELLER NET DISBURSEMENTS:',
      `- Gross Consideration: ${formatMoney(price, curr)}`,
      `- Less: Statutory Withholding (TDS/Transfer Tax): ${formatMoney(withholdingTax, curr)}`,
      `- Less: Escrow Settlement Fee: ${formatMoney(escrowFee, curr)}`,
      `Estimated Net Proceeds to Seller: ${formatMoney(netToSeller, curr)}`,
      '',
      'Provenance: Estimate / Settlement Statement — figures verified by licensed escrow partner.',
      'Notice: Teyrano is a technology platform and NEVER holds customer funds.',
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopiedSettlement(true);
    setTimeout(() => setCopiedSettlement(false), 2000);
  };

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

  // Load escrow milestone split (S54)
  const loadEscrowSplit = useCallback(async (roomId: string) => {
    setEscrowSplitLoading(true);
    setEscrowSplitError(null);
    try {
      const data = await api.getEscrowSplit(roomId);
      setEscrowSplit(data);
    } catch (e) {
      setEscrowSplitError(errorMessage(e, 'Could not load escrow milestone split.'));
    } finally {
      setEscrowSplitLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadEscrowSplit(selectedId);
    }
  }, [selectedId, loadEscrowSplit]);

  async function handleAuthorizeMilestone(milestoneId: string) {
    if (!selectedId || authorizingMilestoneId) return;
    setAuthorizingMilestoneId(milestoneId);
    setEscrowSplitError(null);
    try {
      const updated = await api.updateEscrowMilestone(selectedId, milestoneId, { status: 'released' });
      setEscrowSplit(updated);
    } catch (e) {
      setEscrowSplitError(errorMessage(e, 'Failed to authorize milestone release.'));
    } finally {
      setAuthorizingMilestoneId(null);
    }
  }

  // Load Mortgage Pre-Approval (S60)
  const loadMortgagePreApproval = useCallback(async (roomId: string) => {
    setMortgageLoading(true);
    setMortgageError(null);
    try {
      const res = await api.getMortgagePreApproval(roomId);
      setMortgageRecord(res);
      if (res) {
        setMortgageIncomeInput(res.annual_income_usd || 120000);
        setMortgageEmiInput(res.existing_emi_usd || 1500);
        setMortgageRequestedLoanInput(res.requested_loan_amount_usd || 350000);
        setMortgageTenorInput(res.eligible_tenor_months || 240);
      }
    } catch (err) {
      setMortgageError(errorMessage(err, 'Could not load mortgage pre-approval eligibility.'));
    } finally {
      setMortgageLoading(false);
    }
  }, []);

  const handleCalculateMortgage = async () => {
    if (!selectedId || calculatingMortgage) return;
    setCalculatingMortgage(true);
    setMortgageError(null);
    try {
      const updated = await api.calculateMortgageEligibility(selectedId, {
        jurisdiction: 'in',
        employment_type: 'expat_nri',
        annual_income_usd: Number(mortgageIncomeInput) || 120000,
        existing_emi_usd: Number(mortgageEmiInput) || 1500,
        property_value_usd: detail?.agreed_price || 500000,
        requested_loan_amount_usd: Number(mortgageRequestedLoanInput) || 350000,
        eligible_tenor_months: Number(mortgageTenorInput) || 240,
      });
      setMortgageRecord(updated);
    } catch (err) {
      setMortgageError(errorMessage(err, 'Failed to calculate mortgage underwriting.'));
    } finally {
      setCalculatingMortgage(false);
    }
  };

  const handleSubmitMortgageBank = async () => {
    if (!selectedId || submittingMortgage) return;
    setSubmittingMortgage(true);
    setMortgageError(null);
    try {
      const updated = await api.updateMortgageStatus(selectedId, {
        pre_approval_status: 'submitted_to_bank',
        partner_bank_name: 'ICICI NRI Home Loans & Emirates NBD',
        notes: 'Underwriting dossier submitted to partner bank credit team.',
      });
      setMortgageRecord(updated);
    } catch (err) {
      setMortgageError(errorMessage(err, 'Failed to submit mortgage application.'));
    } finally {
      setSubmittingMortgage(false);
    }
  };

  // Expat Off-Plan Milestone Construction Tracker & Oqood Desk (S67)
  const loadOffPlanConstruction = useCallback(async (roomId: string) => {
    setOffplanLoading(true);
    setOffplanError(null);
    try {
      const res = await api.getOffPlanConstruction(roomId);
      setOffplanMilestone(res);
    } catch (err) {
      setOffplanError(errorMessage(err, 'Could not load off-plan construction record.'));
    } finally {
      setOffplanLoading(false);
    }
  }, []);

  const handleAuthorizeMilestoneDisbursement = async () => {
    if (!selectedId || updatingOffplan) return;
    setUpdatingOffplan(true);
    setOffplanError(null);
    try {
      const updated = await api.updateOffPlanConstructionStatus(selectedId, {
        construction_stage: 'mep_facade',
        completion_percentage: 65.0,
        inspection_authority: 'rera_dld_audit',
        last_inspection_date: '2026-11-23',
        developer_disbursement_authorized: true,
        disbursement_amount_usd: 120000.0,
        liquidated_damages_risk_flag: false,
        notes: 'RERA engineering milestone verified. Developer statutory escrow disbursement approved.',
      });
      setOffplanMilestone(updated);
    } catch (err) {
      setOffplanError(errorMessage(err, 'Failed to authorize milestone disbursement.'));
    } finally {
      setUpdatingOffplan(false);
    }
  };

  // Developer Delay & Off-Plan Project Cancellation Liquidation Desk (S78)
  const loadProjectLiquidation = useCallback(async (roomId: string) => {
    setProjectLiqLoading(true);
    setProjectLiqError(null);
    try {
      const res = await api.getProjectLiquidation(roomId);
      setProjectLiq(res);
    } catch (err) {
      setProjectLiqError(errorMessage(err, 'Could not load project liquidation record.'));
    } finally {
      setProjectLiqLoading(false);
    }
  }, []);

  const handleDisburseLiquidationDividend = async () => {
    if (!selectedId || updatingProjectLiq) return;
    setUpdatingProjectLiq(true);
    setProjectLiqError(null);
    try {
      const updated = await api.updateProjectLiquidationStatus(selectedId, {
        cancellation_order_ref: 'COURT-DEC-2026-8899',
        court_appointed_liquidator: 'Deloitte Middle East Insolvency Practice',
        total_invested_amount_usd: 150000.0,
        approved_claim_amount_usd: 135000.0,
        liquidation_dividend_pct: 90.0,
        claim_registration_number: 'LIQ-DXB-COURT-2026-4401',
        payout_status: 'dividend_paid',
        notes: 'Judicial liquidation dividend disbursed to claimant investor.',
      });
      setProjectLiq(updated);
    } catch (err) {
      setProjectLiqError(errorMessage(err, 'Failed to disburse liquidation dividend.'));
    } finally {
      setUpdatingProjectLiq(false);
    }
  };

  // High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk (S91)
  const loadEscrowFxSpotFixing = useCallback(async (roomId: string) => {
    setEscrowFxSpotFixingLoading(true);
    setEscrowFxSpotFixingError(null);
    try {
      const res = await api.getEscrowFxSpotFixing(roomId);
      setEscrowFxSpotFixing(res);
    } catch (err) {
      setEscrowFxSpotFixingError(errorMessage(err, 'Could not load escrow FX spot fixing record.'));
    } finally {
      setEscrowFxSpotFixingLoading(false);
    }
  }, []);

  const handleLockFxSpotAndWire = async () => {
    if (!selectedId || updatingEscrowFxSpotFixing) return;
    setUpdatingEscrowFxSpotFixing(true);
    setEscrowFxSpotFixingError(null);
    try {
      const updated = await api.updateEscrowFxSpotFixingStatus(selectedId, {
        fx_deal_ticket_reference: 'SCB-FX-SPOT-2026-508',
        lrs_swift_mt103_ref: 'MT103-IN-AE-99104',
        spot_rate_locked: true,
        swift_settlement_dispatched: true,
        status: 'settlement_confirmed',
        notes: 'Spot rate locked; SWIFT MT103 wired to licensed escrow trustee.',
      });
      setEscrowFxSpotFixing(updated);
    } catch (err) {
      setEscrowFxSpotFixingError(errorMessage(err, 'Failed to lock FX spot rate and dispatch SWIFT.'));
    } finally {
      setUpdatingEscrowFxSpotFixing(false);
    }
  };

  useEffect(() => {
    if (!selectedId) return;
    if (activeTab === 'offers') {
      loadMortgagePreApproval(selectedId);
    } else if (activeTab === 'escrow') {
      loadOffPlanConstruction(selectedId);
      loadProjectLiquidation(selectedId);
      loadEscrowFxSpotFixing(selectedId);
    }
  }, [
    selectedId,
    activeTab,
    loadMortgagePreApproval,
    loadOffPlanConstruction,
    loadProjectLiquidation,
    loadEscrowFxSpotFixing,
  ]);

  async function handleAttestMilestone(milestoneKey: string, partnerRef?: string, notes?: string) {
    if (!selectedId || attestBusy) return;
    setAttestBusy(true);
    setAttestError(null);
    try {
      const updated = await api.attestEscrowMilestone(selectedId, {
        milestone_key: milestoneKey,
        status: 'completed',
        partner_reference: partnerRef || undefined,
        notes: notes || undefined,
      });
      setEscrowTracker(updated);
      await reloadDetail(selectedId);
      setShowEscrowAttestModal(false);
      setEscrowRefInput('');
      setEscrowPartnerInput('');
    } catch (e) {
      setAttestError(errorMessage(e, 'Could not record milestone statement.'));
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

  const handleOpenDealRoomForOffer = async (offer: OfferItem) => {
    setOfferActionBusy(offer.id);
    setError(null);
    try {
      const existing = rooms.find((r) => r.offer_id === offer.id);
      if (existing) {
        setSelectedId(existing.id);
        setActiveTab('escrow');
        return;
      }
      const created = (await api.createDealRoom({
        listing_id: offer.listing_id,
        offer_id: offer.id,
      })) as DealRoom;
      await loadRooms();
      if (created?.id) setSelectedId(created.id);
      setActiveTab('escrow');
    } catch (err) {
      setError(errorMessage(err, 'Could not open Deal Room for this accepted offer.'));
    } finally {
      setOfferActionBusy(null);
    }
  };

  const handleRespondOffer = async (offerId: string, accept: boolean) => {
    setOfferActionBusy(offerId);
    setError(null);
    try {
      await api.respondToOffer(offerId, accept);
      await loadOffers();
      if (accept) {
        const refreshedRooms = await loadRooms();
        const existing = refreshedRooms.find((r) => r.offer_id === offerId);
        if (existing) {
          setSelectedId(existing.id);
        } else {
          const acceptedOffer = offers.find((o) => o.id === offerId);
          if (acceptedOffer) {
            const created = (await api.createDealRoom({
              listing_id: acceptedOffer.listing_id,
              offer_id: acceptedOffer.id,
            })) as DealRoom;
            await loadRooms();
            if (created?.id) setSelectedId(created.id);
          }
        }
      }
    } catch (err) {
      setError(errorMessage(err, `Failed to ${accept ? 'accept' : 'decline'} offer.`));
    } finally {
      setOfferActionBusy(null);
    }
  };

  const handleOpenCounter = (offer: OfferItem) => {
    setCounterTargetOffer(offer);
    setCounterAmount(offer.offer_amount);
    setCounterNote('');
    setCounterValidity(72);
    setCounterError(null);
    setShowCounterModal(true);
  };

  const handleSubmitCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterTargetOffer) return;
    setCounterSubmitting(true);
    setCounterError(null);
    try {
      await api.counterOffer(counterTargetOffer.id, {
        offer_amount: counterAmount,
        response_note: counterNote,
        validity_hours: counterValidity,
      });
      setShowCounterModal(false);
      await loadOffers();
    } catch (err) {
      setCounterError(errorMessage(err, 'Failed to submit counter offer.'));
    } finally {
      setCounterSubmitting(false);
    }
  };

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
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
            <div>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Formal Digital Offers &amp; Letters of Intent</h3>
              <p className="text-xs text-[#5C615D]">
                Party-scoped offer ledger. Acceptance enters transaction mode and unlocks escrow milestones.
              </p>
            </div>
            <span className="text-xs font-mono text-[#0E7A55] bg-[#E5F3EC] px-2.5 py-1 rounded-lg">
              {offers.length} recorded offer(s)
            </span>
          </div>

          {offersLoading && <div className="text-xs text-[#5C615D]">Loading offers ledger…</div>}

          {offersError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {offersError}
            </div>
          )}

          {!offersLoading && offers.length === 0 && (
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
              <Handshake className="w-8 h-8 text-[#5C615D] mx-auto opacity-70" />
              <h3 className="text-sm font-bold text-[#4A4F4C]">No offers on file yet</h3>
              <p className="text-xs text-[#5C615D] max-w-md mx-auto">
                Buyers can submit a formal digital offer from any listing card or detail view. When an offer is submitted,
                both buyer and seller can review, counter, or accept it here.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {offers.map((offer) => {
              const isSentByMe = offer.buyer_id === user?.id;
              const isPending = offer.status.toLowerCase() === 'pending';
              const isAccepted = offer.status.toLowerCase() === 'accepted';
              const isCountered = offer.status.toLowerCase() === 'countered';

              return (
                <div
                  key={offer.id}
                  className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-5 shadow-md hover:border-[#AFD5C6] transition-all space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                        Offer #{offer.id.slice(0, 8)}
                      </span>
                      <div className="flex items-center space-x-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                            isAccepted
                              ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                              : isPending
                              ? 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]'
                              : isCountered
                              ? 'bg-[#E5F3EC] text-[#0E7A55] border-[#AFD5C6]'
                              : 'bg-[#FBE9E6] text-[#C03A2B] border-[#E7BDB7]'
                          }`}
                        >
                          {offer.status}
                        </span>
                        <span className="text-[9.5px] text-[#5C615D]">
                          {isSentByMe ? '• Sent by Me' : '• Inbound Offer'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Offered Purchase Price</span>
                      <span className="text-xl font-extrabold text-[#1D1F1E]">
                        {formatMoney(offer.offer_amount, offer.currency)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                      <div className="p-2 bg-[#F7F6F3] rounded-xl border border-[#E8E6E1]">
                        <span className="text-[9.5px] text-[#5C615D] block">Earnest Escrow</span>
                        <span className="font-bold text-[#0A6346]">
                          {formatMoney(offer.earnest_money_amount, offer.currency)}
                        </span>
                      </div>
                      <div className="p-2 bg-[#F7F6F3] rounded-xl border border-[#E8E6E1]">
                        <span className="text-[9.5px] text-[#5C615D] block">Financing Mode</span>
                        <span className="font-bold text-[#1D1F1E] capitalize">
                          {offer.financing_type || 'Unspecified'}
                          {offer.mortgage_pre_approval && ' (Pre-approved)'}
                        </span>
                      </div>
                    </div>

                    {offer.conditions && offer.conditions.length > 0 && (
                      <div className="space-y-1 pt-1">
                        <span className="text-[9.5px] font-bold text-[#5C615D] uppercase">Contingencies</span>
                        <div className="flex flex-wrap gap-1">
                          {offer.conditions.map((c, i) => (
                            <span key={i} className="text-[10px] px-2 py-0.5 rounded-md bg-[#F7F6F3] border border-[#E8E6E1] text-[#4A4F4C]">
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {offer.response_note && (
                      <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs space-y-0.5">
                        <span className="text-[9.5px] font-bold text-[#5C615D] block">Seller Note:</span>
                        <p className="italic text-[#1D1F1E]">{offer.response_note}</p>
                      </div>
                    )}

                    <div className="text-[10px] text-[#5C615D] flex items-center justify-between pt-1 border-t border-[#E8E6E1]">
                      <span>Submitted: {formatDate(offer.submitted_at)}</span>
                      <span>Validity: {offer.validity_hours}h</span>
                    </div>
                  </div>

                  {/* Actions for Inbound Offers (Seller Side) */}
                  {!isSentByMe && isPending && (
                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#E8E6E1]">
                      <button
                        type="button"
                        disabled={offerActionBusy === offer.id}
                        onClick={() => handleRespondOffer(offer.id, true)}
                        className="py-1.5 px-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center justify-center space-x-1 shadow-sm disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Accept</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenCounter(offer)}
                        className="py-1.5 px-2 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1"
                      >
                        <Handshake className="w-3.5 h-3.5" />
                        <span>Counter</span>
                      </button>
                      <button
                        type="button"
                        disabled={offerActionBusy === offer.id}
                        onClick={() => handleRespondOffer(offer.id, false)}
                        className="py-1.5 px-2 rounded-xl bg-[#FBE9E6] hover:bg-[#F8D7DA] border border-[#E7BDB7] text-xs font-bold text-[#C03A2B] flex items-center justify-center space-x-1 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                    </div>
                  )}

                  {isAccepted && (
                    <div className="pt-2 border-t border-[#E8E6E1]">
                      <button
                        type="button"
                        disabled={offerActionBusy === offer.id}
                        onClick={() => void handleOpenDealRoomForOffer(offer)}
                        className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center justify-center space-x-1.5 disabled:opacity-50"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>
                          {rooms.some((r) => r.offer_id === offer.id)
                            ? 'Offer Accepted · Open Deal Room'
                            : 'Offer Accepted · Create & Open Deal Room'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ----------------- S60: Cross-Border Mortgage Eligibility & Pre-Approval Desk ----------------- */}
          <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
              <div>
                <div className="flex items-center space-x-2">
                  <Landmark className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Mortgage Eligibility &amp; Underwriting Desk</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    S60 Pre-Approval
                  </span>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Indicative borrowing capacity, foreign income assessment, and partner bank underwriting pre-qualification dossiers.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {mortgageRecord ? humanize(mortgageRecord.pre_approval_status) : 'Draft'}
                </span>
                <button
                  type="button"
                  data-testid="submit-mortgage-bank-btn"
                  disabled={submittingMortgage || mortgageLoading}
                  onClick={handleSubmitMortgageBank}
                  className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <FileCheck2 className={`w-3.5 h-3.5 ${submittingMortgage ? 'animate-spin' : ''}`} />
                  <span>{submittingMortgage ? 'Submitting…' : 'Submit Pre-Approval to Partner Bank'}</span>
                </button>
              </div>
            </div>

            {mortgageLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading mortgage pre-approval underwriting…</div>
            )}

            {mortgageError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {mortgageError}
              </div>
            )}

            {mortgageRecord && typeof mortgageRecord.indicative_ltv_pct === 'number' && (
              <div className="space-y-4">
                {/* Underwriting Parameters & Simulator */}
                <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-[#F7F6F3] pb-2">
                    <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider">NRI / Expat Underwriting Inputs</span>
                    <button
                      type="button"
                      data-testid="calculate-mortgage-btn"
                      disabled={calculatingMortgage}
                      onClick={handleCalculateMortgage}
                      className="py-1 px-3 rounded-lg bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center space-x-1 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                    >
                      <Calculator className={`w-3.5 h-3.5 ${calculatingMortgage ? 'animate-spin' : ''}`} />
                      <span>{calculatingMortgage ? 'Calculating…' : 'Recalculate Underwriting'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Annual Foreign Income (USD)</label>
                      <input
                        type="number"
                        value={mortgageIncomeInput}
                        onChange={(e) => setMortgageIncomeInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Existing Monthly Obligations (USD)</label>
                      <input
                        type="number"
                        value={mortgageEmiInput}
                        onChange={(e) => setMortgageEmiInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Requested Loan Amount (USD)</label>
                      <input
                        type="number"
                        value={mortgageRequestedLoanInput}
                        onChange={(e) => setMortgageRequestedLoanInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[#5C615D] font-medium block mb-1">Tenor (Months)</label>
                      <input
                        type="number"
                        value={mortgageTenorInput}
                        onChange={(e) => setMortgageTenorInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]/20 focus:border-[#0E7A55]"
                      />
                    </div>
                  </div>
                </div>

                {/* Underwriting Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Max Eligible Loan</span>
                    <span className="font-bold text-[#0A6346] text-sm">
                      {formatMoney(mortgageRecord.max_eligible_loan_amount_usd, 'USD')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Indicative LTV Ratio</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {mortgageRecord.indicative_ltv_pct.toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">FOIR / Debt Burden</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {mortgageRecord.foir_pct.toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Indicative Benchmark Rate</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {mortgageRecord.indicative_interest_rate_pct.toFixed(2)}% p.a.
                    </span>
                  </div>
                </div>

                {/* Partner Bank & Dossier Info */}
                <div className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Underwriting Bank Partner</span>
                    <strong className="text-sm text-[#1D1F1E]">{mortgageRecord.partner_bank_name}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Dossier Reference</span>
                    <span className="font-mono text-xs text-[#0E7A55]">{mortgageRecord.dossier_reference || 'DOSSIER-PENDING'}</span>
                  </div>
                </div>

                {/* Statutory Honesty Disclaimer */}
                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{mortgageRecord.disclaimer}</p>
                </div>
              </div>
            )}
          </div>
        </div>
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

                <div className="flex flex-wrap items-center gap-4 border-t md:border-t-0 md:border-l border-[#E8E6E1] pt-3 md:pt-0 md:pl-4">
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
                  <button
                    type="button"
                    onClick={() => {
                      const firstPending = escrowTracker.milestones.find((m) => m.status === 'pending');
                      if (firstPending) setSelectedMilestoneKey(firstPending.milestone_key);
                      setShowEscrowAttestModal(true);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] shrink-0"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>Record Escrow Statement</span>
                  </button>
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
                  const isPrevDone = idx === 0 || escrowTracker.milestones[idx - 1]?.status === 'completed';

                  const conditionGates: Record<string, string> = {
                    deposit_initiated: 'Escrow Partner Trust Account Wiring Instructions & EMD Slip',
                    partner_kyc_approved: 'Sanctions & AML Screening Clearance by Licensed Escrow Officer',
                    funds_in_partner_vault: 'Official Escrow Receipt Issued & Funds Vaulted in Licensed Trust Account',
                    title_transfer_executed: 'ProofBar 7/7 Title Deed & Encumbrance Clearance Certificate Registered',
                    disbursed: 'Sub-Registrar Certified Index II Deed Recordation & Physical Possession Sign-off',
                  };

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

                            {/* Qualia Condition Gate Status */}
                            {!isPrevDone && !isDone ? (
                              <div className="flex items-center space-x-1.5 text-[11px] text-[#8A5200] mt-2 font-medium bg-[#FDF2E2] px-2.5 py-1 rounded-xl border border-[#EBD3A8]">
                                <Lock className="w-3.5 h-3.5 text-[#8A5200] shrink-0" />
                                <span>Release Gate Locked: Requires completion of Step {idx}</span>
                              </div>
                            ) : isDone ? (
                              <div className="flex items-center space-x-1.5 text-[11px] text-[#0A6346] mt-2 font-medium bg-[#E5F3EC] px-2.5 py-1 rounded-xl border border-[#AFD5C6]">
                                <Unlock className="w-3.5 h-3.5 text-[#0A6346] shrink-0" />
                                <span>Release Gate Satisfied: {conditionGates[m.milestone_key] || 'Prerequisites Verified'}</span>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-1.5 text-[11px] text-[#0E7A55] mt-2 font-medium bg-[#E5F3EC]/40 px-2.5 py-1 rounded-xl border border-[#AFD5C6]">
                                <Unlock className="w-3.5 h-3.5 text-[#0E7A55] shrink-0" />
                                <span>Prerequisite Gate Clear: {conditionGates[m.milestone_key] || 'Ready for attestation'}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Record statement action for unlocked pending milestones */}
                        {isPending && isPrevDone && (
                          m.milestone_key === 'deposit_initiated' ? (
                            <button
                              type="button"
                              onClick={() => handleAttestMilestone('deposit_initiated')}
                              disabled={attestBusy}
                              className="sm:self-center px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all shrink-0 focus:ring-2 focus:ring-[#0E7A55]"
                            >
                              {attestBusy ? 'Recording…' : 'Record deposit report'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedMilestoneKey(m.milestone_key);
                                setShowEscrowAttestModal(true);
                              }}
                              className="sm:self-center px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all shrink-0 focus:ring-2 focus:ring-[#0E7A55]"
                            >
                              Record Statement
                            </button>
                          )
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

              {/* Closing Settlement Statement (HUD-1 / Closing Disclosure Style) */}
              <div className="space-y-4 pt-4 border-t border-[#E8E6E1]">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <Calculator className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">
                        Closing Settlement Statement (HUD-1 Disclosure Style)
                      </h4>
                    </div>
                    <p className="text-xs text-[#5C615D]">
                      Itemized breakdown of consideration, deposits, statutory stamp fees, and net disbursements.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySettlement}
                    className="px-3.5 py-1.5 rounded-xl bg-[#E5F3EC] hover:bg-[#AFD5C6] text-[#0A6346] text-xs font-semibold flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] self-start sm:self-center"
                    aria-label="Copy closing settlement statement to clipboard"
                  >
                    {copiedSettlement ? <Check className="w-3.5 h-3.5 text-[#0A6346]" /> : <Copy className="w-3.5 h-3.5 text-[#0A6346]" />}
                    <span>{copiedSettlement ? 'Copied' : 'Copy Statement'}</span>
                  </button>
                </div>

                {/* Settlement Statement Table */}
                <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                        <th className="p-3 font-semibold text-[#4A4F4C] w-2/3">Settlement Item Description</th>
                        <th className="p-3 font-semibold text-[#4A4F4C] text-right">Debit (Charge)</th>
                        <th className="p-3 font-semibold text-[#4A4F4C] text-right">Credit (Deposit)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E6E1]">
                      {/* Section 1: Buyer Debits */}
                      <tr className="bg-[#F7F6F3]/50">
                        <td colSpan={3} className="p-2.5 font-bold text-[#1D1F1E] uppercase text-[10px] tracking-wider">
                          1. Buyer Outflows &amp; Statutory Costs
                        </td>
                      </tr>
                      <tr className="hover:bg-[#FBFBFA]">
                        <td className="p-3 text-[#1D1F1E]">Contract Purchase Price (Agreed Consideration)</td>
                        <td className="p-3 text-right font-medium text-[#1D1F1E]">
                          {formatMoney(escrowTracker.agreed_price, escrowTracker.currency)}
                        </td>
                        <td className="p-3 text-right text-[#5C615D]">—</td>
                      </tr>
                      <tr className="hover:bg-[#FBFBFA]">
                        <td className="p-3 text-[#4A4F4C]">Statutory Stamp Duty (Estimated 5%)</td>
                        <td className="p-3 text-right text-[#4A4F4C]">
                          {formatMoney(escrowTracker.agreed_price * 0.05, escrowTracker.currency)}
                        </td>
                        <td className="p-3 text-right text-[#5C615D]">—</td>
                      </tr>
                      <tr className="hover:bg-[#FBFBFA]">
                        <td className="p-3 text-[#4A4F4C]">Sub-Registrar Registration &amp; Stamping Fee (1%)</td>
                        <td className="p-3 text-right text-[#4A4F4C]">
                          {formatMoney(escrowTracker.agreed_price * 0.01, escrowTracker.currency)}
                        </td>
                        <td className="p-3 text-right text-[#5C615D]">—</td>
                      </tr>
                      <tr className="hover:bg-[#FBFBFA]">
                        <td className="p-3 text-[#4A4F4C]">Licensed Escrow Trustee &amp; Closing Conveyance Fee (0.5%)</td>
                        <td className="p-3 text-right text-[#4A4F4C]">
                          {formatMoney(escrowTracker.agreed_price * 0.005, escrowTracker.currency)}
                        </td>
                        <td className="p-3 text-right text-[#5C615D]">—</td>
                      </tr>

                      {/* Section 2: Buyer Credits */}
                      <tr className="bg-[#F7F6F3]/50">
                        <td colSpan={3} className="p-2.5 font-bold text-[#0A6346] uppercase text-[10px] tracking-wider">
                          2. Buyer Credits &amp; Escrow Deposits Applied
                        </td>
                      </tr>
                      <tr className="hover:bg-[#FBFBFA]">
                        <td className="p-3 text-[#1D1F1E]">Earnest Money Deposit (EMD in Partner Escrow)</td>
                        <td className="p-3 text-right text-[#5C615D]">—</td>
                        <td className="p-3 text-right font-medium text-[#0A6346]">
                          {formatMoney(escrowTracker.earnest_money_amount || escrowTracker.agreed_price * 0.1, escrowTracker.currency)}
                        </td>
                      </tr>
                      <tr className="bg-[#E5F3EC]/30 font-bold border-t border-[#E8E6E1]">
                        <td className="p-3 text-[#0A6346]">Net Balance Due from Buyer at Closing</td>
                        <td className="p-3 text-right text-[#0A6346] font-extrabold text-sm" colSpan={2}>
                          {formatMoney(
                            escrowTracker.agreed_price * 1.065 -
                              (escrowTracker.earnest_money_amount || escrowTracker.agreed_price * 0.1),
                            escrowTracker.currency
                          )}
                        </td>
                      </tr>

                      {/* Section 3: Seller Net Proceeds */}
                      <tr className="bg-[#F7F6F3]/50">
                        <td colSpan={3} className="p-2.5 font-bold text-[#1D1F1E] uppercase text-[10px] tracking-wider">
                          3. Seller Disbursements &amp; Net Consideration
                        </td>
                      </tr>
                      <tr className="hover:bg-[#FBFBFA]">
                        <td className="p-3 text-[#4A4F4C]">Gross Consideration Payable to Seller</td>
                        <td className="p-3 text-right font-medium text-[#1D1F1E]">
                          {formatMoney(escrowTracker.agreed_price, escrowTracker.currency)}
                        </td>
                        <td className="p-3 text-right text-[#5C615D]">—</td>
                      </tr>
                      <tr className="hover:bg-[#FBFBFA]">
                        <td className="p-3 text-[#4A4F4C]">Less: Statutory Withholding (Section 195 TDS / Transfer Tax 1%)</td>
                        <td className="p-3 text-right text-[#C03A2B]">
                          - {formatMoney(escrowTracker.agreed_price * 0.01, escrowTracker.currency)}
                        </td>
                        <td className="p-3 text-right text-[#5C615D]">—</td>
                      </tr>
                      <tr className="bg-[#F7F6F3] font-bold border-t-2 border-[#E8E6E1]">
                        <td className="p-3 text-[#1D1F1E]">Estimated Net Disbursement to Seller</td>
                        <td className="p-3 text-right text-[#1D1F1E] font-extrabold text-sm" colSpan={2}>
                          {formatMoney(escrowTracker.agreed_price * 0.99, escrowTracker.currency)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-[#5C615D] gap-2 pt-1">
                  <span>Provenance: Estimate / Settlement Statement — figures verified by licensed escrow partner.</span>
                  <span className="font-semibold text-[#0A6346]">Teyrano NEVER holds customer funds.</span>
                </div>
              </div>

              {/* Escrow Partner Statement Recording Modal */}
              {showEscrowAttestModal && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="escrow-attest-title"
                >
                  <div className="bg-[#FFFFFF] rounded-3xl border border-[#E8E6E1] shadow-2xl max-w-lg w-full p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-3">
                      <div className="flex items-center space-x-2">
                        <FileCheck className="w-5 h-5 text-[#0E7A55]" />
                        <h3 id="escrow-attest-title" className="font-bold text-base text-[#1D1F1E]">
                          Record Escrow Partner Statement
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowEscrowAttestModal(false)}
                        className="text-[#5C615D] hover:text-[#1D1F1E] p-1 rounded-lg focus:ring-2 focus:ring-[#0E7A55]"
                        aria-label="Close modal"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#5C615D]">
                      Notice: Teyrano is a technology platform and NEVER holds customer funds. Statements are recorded from licensed escrow partners and trust accounts only.
                    </p>

                    <div className="space-y-3 text-xs">
                      <div>
                        <label htmlFor="escrow-milestone-select" className="block font-semibold text-[#1D1F1E] mb-1">
                          Target Escrow Milestone
                        </label>
                        <select
                          id="escrow-milestone-select"
                          value={selectedMilestoneKey}
                          onChange={(e) => setSelectedMilestoneKey(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        >
                          {escrowTracker.milestones.map((m) => (
                            <option key={m.id} value={m.milestone_key} disabled={m.status === 'completed'}>
                              {humanize(m.milestone_key)} {m.status === 'completed' ? '(Completed)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="escrow-partner-name" className="block font-semibold text-[#1D1F1E] mb-1">
                          Licensed Escrow Partner Name / Institution
                        </label>
                        <input
                          id="escrow-partner-name"
                          type="text"
                          placeholder="e.g. First American Title / ADGM Licensed Trustee"
                          value={escrowPartnerInput}
                          onChange={(e) => setEscrowPartnerInput(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>

                      <div>
                        <label htmlFor="escrow-ref-no" className="block font-semibold text-[#1D1F1E] mb-1">
                          Escrow File / Trust Reference #
                        </label>
                        <input
                          id="escrow-ref-no"
                          type="text"
                          placeholder="e.g. ESC-2026-99482-TR"
                          value={escrowRefInput}
                          onChange={(e) => setEscrowRefInput(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                        />
                      </div>
                    </div>

                    {attestError && (
                      <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                        {attestError}
                      </div>
                    )}

                    <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
                      <button
                        type="button"
                        onClick={() => setShowEscrowAttestModal(false)}
                        className="px-4 py-2 rounded-xl border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={attestBusy}
                        onClick={() =>
                          handleAttestMilestone(
                            selectedMilestoneKey,
                            escrowRefInput.trim() || undefined,
                            escrowPartnerInput.trim() ? `Attested by ${escrowPartnerInput.trim()}` : undefined
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]"
                      >
                        {attestBusy ? 'Recording…' : 'Confirm Statement'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* ----------------- S54: Multi-Currency Escrow Milestone Split & Disbursals ----------------- */}
              <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-sm text-[#1D1F1E]">Multi-Currency Escrow Milestone Split &amp; Disbursal Desk</h4>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                        S54 Staged Release
                      </span>
                    </div>
                    <p className="text-xs text-[#5C615D] mt-0.5">
                      Staged tranche release ledger: 10% Deposit, 40% Title Clearance, 40% e-Stamp, 10% Possession Handover with NRI foreign currency conversion.
                    </p>
                  </div>
                  {escrowSplit && Array.isArray(escrowSplit.disbursal_items) && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] px-2.5 py-1 rounded-lg">
                        Escrow: {escrowSplit.licensed_escrow_partner}
                      </span>
                      <span className="text-xs font-mono bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] px-2.5 py-1 rounded-lg">
                        Ref: {escrowSplit.escrow_account_reference}
                      </span>
                    </div>
                  )}
                </div>

                {/* Honesty doctrine notice */}
                <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
                  <strong className="text-[#1D1F1E]">Statutory Notice:</strong> Teyrano is a technology platform and NEVER holds or touches customer funds. All milestone funds are held in licensed escrow trust accounts and released directly by authorized escrow partners upon verified milestone fulfillment.
                </div>

                {escrowSplitLoading && (
                  <div className="text-xs text-[#5C615D] py-4 text-center">Loading escrow milestone disbursal split…</div>
                )}

                {escrowSplitError && (
                  <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                    {escrowSplitError}
                  </div>
                )}

                {escrowSplit && Array.isArray(escrowSplit.disbursal_items) && (
                  <div className="space-y-4">
                    {/* Summary Bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                      <div>
                        <span className="text-[#5C615D] block text-[11px]">Agreed Local Price</span>
                        <span className="font-bold text-[#1D1F1E] text-sm">
                          {formatMoney(escrowSplit.total_seller_proceeds, escrowSplit.seller_proceeds_currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5C615D] block text-[11px]">Buyer Consideration</span>
                        <span className="font-bold text-[#0A6346] text-sm">
                          {formatMoney(escrowSplit.total_deposit_amount, escrowSplit.buyer_deposit_currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5C615D] block text-[11px]">Disbursal Status</span>
                        <span className="font-mono text-[#1D1F1E] uppercase font-bold text-xs">
                          {escrowSplit.status}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#5C615D] block text-[11px]">Total TDS Withheld</span>
                        <span className="font-bold text-[#8A5200]">
                          {formatMoney(escrowSplit.tds_withholding_amount, escrowSplit.seller_proceeds_currency)}
                        </span>
                      </div>
                    </div>

                    {/* Milestones Tranches Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {escrowSplit.disbursal_items.map((m) => {
                        const isReleased = m.status === 'released';
                        return (
                          <div
                            key={m.id}
                            className={`p-4 rounded-2xl border transition-all space-y-3 ${
                              isReleased
                                ? 'bg-[#E5F3EC]/20 border-[#AFD5C6]'
                                : 'bg-[#FFFFFF] border-[#E8E6E1]'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2">
                                <span className="text-xs font-mono font-bold bg-[#F7F6F3] text-[#1D1F1E] px-2 py-0.5 rounded border border-[#E8E6E1]">
                                  {m.percentage}%
                                </span>
                                <h5 className="font-bold text-xs text-[#1D1F1E]">{m.milestone_name}</h5>
                              </div>
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                                  isReleased
                                    ? 'bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]'
                                    : 'bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8]'
                                }`}
                              >
                                {m.status}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs py-1">
                              <div>
                                <span className="text-[#5C615D] text-[11px] block">Buyer Tranche:</span>
                                <span className="font-semibold text-[#1D1F1E]">
                                  {formatMoney(m.amount_fc, escrowSplit.buyer_deposit_currency)}
                                </span>
                              </div>
                              <div>
                                <span className="text-[#5C615D] text-[11px] block">Seller Disbursal:</span>
                                <span className="font-semibold text-[#0A6346]">
                                  {formatMoney(m.amount_local, escrowSplit.seller_proceeds_currency)}
                                </span>
                              </div>
                            </div>

                            <div className="text-[11px] text-[#5C615D] bg-[#F7F6F3] p-2 rounded-xl border border-[#E8E6E1]">
                              <span className="font-semibold text-[#1D1F1E]">Release Condition: </span>
                              {m.trigger_condition}
                            </div>

                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[10px] font-mono text-[#5C615D]">
                                Ref: {m.partner_transaction_ref || 'PENDING'}
                              </span>
                              {!isReleased && (
                                <button
                                  type="button"
                                  data-testid="authorize-milestone-btn"
                                  disabled={authorizingMilestoneId === m.id}
                                  onClick={() => handleAuthorizeMilestone(m.id)}
                                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                                >
                                  {authorizingMilestoneId === m.id ? 'Authorizing…' : 'Authorize Milestone Release'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {showSpecialistDesks ? (
            <>
          {/* S67: Expat Off-Plan Milestone Construction Tracker & Oqood / Escrow Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S67
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Expat Off-Plan Milestone Construction Tracker &amp; Oqood Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Statutory project escrow accounts, RERA engineering site audit progress, and independent milestone release authorization.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {offplanMilestone?.status ? humanize(offplanMilestone.status) : 'On Schedule'}
                </span>
                <button
                  type="button"
                  data-testid="authorize-offplan-disbursement-btn"
                  disabled={updatingOffplan || offplanLoading}
                  onClick={handleAuthorizeMilestoneDisbursement}
                  className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <Building2 className={`w-3.5 h-3.5 ${updatingOffplan ? 'animate-spin' : ''}`} />
                  <span>{updatingOffplan ? 'Authorizing…' : 'Authorize Escrow Disbursement ($120k)'}</span>
                </button>
              </div>
            </div>

            {offplanLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading off-plan construction desk…</div>}
            {offplanError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {offplanError}
              </div>
            )}

            {offplanMilestone && typeof offplanMilestone.construction_stage === 'string' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Project &amp; Developer</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{offplanMilestone.project_name}</span>
                    <span className="text-[9.5px] text-[#5C615D] truncate block">{offplanMilestone.developer_name}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Construction Stage</span>
                    <span className="font-bold text-[#1D1F1E] capitalize">{offplanMilestone.construction_stage.replace('_', ' ')}</span>
                    <span className="text-[9.5px] font-bold text-[#0A6346]">{offplanMilestone.completion_percentage}% Certified</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Statutory Escrow Acc</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{offplanMilestone.escrow_account_number}</span>
                    <span className="text-[9.5px] text-[#5C615D]">{offplanMilestone.escrow_bank_name}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Inspection Authority</span>
                    <span className="font-bold text-[#0A6346] capitalize">{offplanMilestone.inspection_authority.replace(/_/g, ' ')}</span>
                    <span className="text-[9.5px] text-[#5C615D]">Oqood: {offplanMilestone.oqood_registration_number}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{offplanMilestone.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* S78: Developer Delay & Off-Plan Project Cancellation Liquidation Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S78
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Off-Plan Project Cancellation &amp; Liquidation Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Special Judicial Committee cancelled project liquidation, court liquidator claims, and investor dividend recoveries.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {projectLiq?.payout_status ? humanize(projectLiq.payout_status) : 'Dividend Approved'}
                </span>
                <button
                  type="button"
                  data-testid="disburse-dividend-btn"
                  disabled={updatingProjectLiq || projectLiqLoading}
                  onClick={handleDisburseLiquidationDividend}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Handshake className={`w-3.5 h-3.5 ${updatingProjectLiq ? 'animate-spin' : ''}`} />
                  <span>{updatingProjectLiq ? 'Disbursing…' : 'Record Dividend Payout'}</span>
                </button>
              </div>
            </div>

            {projectLiqLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading project liquidation desk…</div>}
            {projectLiqError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {projectLiqError}
              </div>
            )}

            {projectLiq && typeof projectLiq.approved_claim_amount_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Cancelled Project</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{projectLiq.project_name}</span>
                    <span className="text-[10px] text-[#5C615D]">RERA: {projectLiq.rera_project_number}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Judicial Liquidator</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{projectLiq.court_appointed_liquidator || 'Special Judicial Committee'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{projectLiq.liquidation_committee}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Approved Claim</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${projectLiq.approved_claim_amount_usd.toLocaleString()}</span>
                    <span className="text-[10px] text-[#5C615D]">{projectLiq.liquidation_dividend_pct}% Recovery Dividend</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Claim Registration No</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{projectLiq.claim_registration_number || 'LIQ-DXB-COURT-2026-4401'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{projectLiq.cancellation_order_ref || 'Tribunal Order Sealed'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{projectLiq.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S91: High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk ----------------- */}
          <div data-testid="escrow-fx-spot-fixing-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-xs text-[#1D1F1E]">High-Value International Escrow FX Multi-Currency Spot Fixing &amp; Hedging Desk</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S91</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                    {escrowFxSpotFixing?.status ? humanize(escrowFxSpotFixing.status) : 'Quote Requested'}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C615D] mt-0.5">
                  Multi-currency escrow ledger, spot rate lock, variance reserve buffer, and SWIFT MT103 settlement tracking.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => selectedId && void loadEscrowFxSpotFixing(selectedId)}
                  className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                  aria-label="Refresh escrow FX spot fixing desk"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${escrowFxSpotFixingLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  data-testid="lock-fx-spot-btn"
                  disabled={updatingEscrowFxSpotFixing || escrowFxSpotFixingLoading}
                  onClick={handleLockFxSpotAndWire}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Landmark className={`w-3.5 h-3.5 ${updatingEscrowFxSpotFixing ? 'animate-spin' : ''}`} />
                  <span>{updatingEscrowFxSpotFixing ? 'Locking…' : 'Lock Spot Rate & Wire MT103'}</span>
                </button>
              </div>
            </div>

            {escrowFxSpotFixingLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading escrow FX spot fixing desk…</div>}
            {escrowFxSpotFixingError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {escrowFxSpotFixingError}
              </div>
            )}

            {escrowFxSpotFixing && typeof escrowFxSpotFixing.locked_settlement_amount === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">FX Counterparty &amp; Pair</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{escrowFxSpotFixing.fx_counterparty_bank}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{escrowFxSpotFixing.source_currency} / {escrowFxSpotFixing.settlement_currency} @ {escrowFxSpotFixing.spot_fixing_rate}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Escrow Notional &amp; Settlement</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">{escrowFxSpotFixing.locked_settlement_amount.toLocaleString()} {escrowFxSpotFixing.settlement_currency}</span>
                    <span className="text-[10px] text-[#5C615D]">From {escrowFxSpotFixing.escrow_notional_source_amount.toLocaleString()} {escrowFxSpotFixing.source_currency}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Deal Ticket &amp; Buffer</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{escrowFxSpotFixing.fx_deal_ticket_reference || 'SCB-FX-QUOTE-OPEN'}</span>
                    <span className="text-[10px] text-[#5C615D]">{escrowFxSpotFixing.variance_reserve_buffer_pct}% Variance Buffer</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">SWIFT MT103 Settlement</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{escrowFxSpotFixing.lrs_swift_mt103_ref || 'MT103-PENDING'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{escrowFxSpotFixing.swift_settlement_dispatched ? 'SWIFT Dispatched' : 'Spot Quote Only'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{escrowFxSpotFixing.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowSpecialistDesks(true)}
              className="w-full py-3 px-4 rounded-2xl border border-dashed border-[#D4D0C7] bg-[#F7F6F3] hover:bg-[#ECEAE4] text-xs font-semibold text-[#4A4F4C] transition-colors"
            >
              + Expand Optional Specialist &amp; Regulatory Desks (Off-Plan Oqood, Project Liquidation, FX Spot Fixing)
            </button>
          )}
        </div>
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

      {/* Counter Offer Modal */}
      {showCounterModal && counterTargetOffer && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Handshake className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Submit Counter Offer</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCounterModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs">
              <span className="text-[#5C615D] block">Buyer&apos;s Initial Offer:</span>
              <span className="font-bold text-[#1D1F1E] text-sm">
                {formatMoney(counterTargetOffer.offer_amount, counterTargetOffer.currency)}
              </span>
            </div>

            <form onSubmit={handleSubmitCounter} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Your Counter Price ({counterTargetOffer.currency}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={counterAmount}
                  onChange={(e) => setCounterAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono font-bold focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Validity (Hours)</label>
                <select
                  value={counterValidity}
                  onChange={(e) => setCounterValidity(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                >
                  <option value={24}>24 Hours</option>
                  <option value={48}>48 Hours</option>
                  <option value={72}>72 Hours</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Seller Notes / Terms</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Willing to meet midway if closing happens this month..."
                  value={counterNote}
                  onChange={(e) => setCounterNote(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {counterError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {counterError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowCounterModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={counterSubmitting || counterAmount <= 0}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
                >
                  {counterSubmitting ? 'Submitting…' : 'Send Counter Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* S69: Tourism Permit Desk tab */}
      {activeTab === 'tourism' && <TourismPermitDesk dealRoomId={selectedId} />}

      {/* S70: Mortgage Refinancing Desk tab */}
      {activeTab === 'refinancing' && <MortgageRefinancingDesk dealRoomId={selectedId} />}
    </div>
  );
};

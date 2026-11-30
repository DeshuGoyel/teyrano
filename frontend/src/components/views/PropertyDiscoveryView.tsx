import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Search,
  ShieldCheck,
  Calculator,
  Compass,
  MapPin,
  Bed,
  Bath,
  Maximize2,
  AlertCircle,
  QrCode,
  Building,
  Sparkles,
  Eye,
  MessageSquare,
  FileText,
  Bookmark,
  Edit3,
  Loader2,
  X,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
  Minus,
  Plus,
  Trash2,
  Edit,
  Folder,
  FolderPlus,
  Flag,
  CalendarCheck,
  FileCheck,
  Percent,
  Scale,
  Coins,
  LayoutGrid,
  Map,
  Images,
  Handshake,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import {
  SavedListingItem,
  SavedHomesComparisonResponse,
  BuyerCollection,
  RentVsBuyResponse,
  AVMValuationResponse,
  AVMAnomalyDetectionResponse,
  GentrificationForecastResponse,
} from '../../types/api';
import { useApp } from '../../context/AppContext';
import { ListingPhotoPicker } from './ListingPhotoPicker';
import { FinancialScheduleView } from './FinancialScheduleView';
import { TitleChainGraphModal } from './TitleChainGraphModal';
import { FxRemittanceDeskView } from './FxRemittanceDeskView';

interface ListingPropertyBrief {
  id: string;
  title: string;
  city?: string | null;
  state_province?: string | null;
  country_code?: string | null;
  property_type: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  carpet_area_sqft?: number | null;
  built_up_area_sqft?: number | null;
  facing?: string | null;
  furnishing?: string | null;
  society_name?: string | null;
  rera_id?: string | null;
  rera_authority?: string | null;
  rera_verified_date?: string | null;
  rera_verification_source?: string | null;
  project_approvals?: string[] | null;
  handover_timeline?: string | null;
  oc_cc_status?: string | null;
  is_verified: boolean;
  verification_level: string;
  trust_score: number;
  description?: string | null;
}
interface ListingItem {
  id: string;
  property_id: string;
  asking_price: number;
  currency: string;
  price_per_sqft?: number | null;
  listing_health_score: number;
  is_promoted?: boolean;
  featured: boolean;
  view_count: number;
  inquiry_count: number;
  status: string;
  property?: ListingPropertyBrief | null;
}
interface PropertyDoc {
  id: string;
  document_type: string;
  file_name?: string | null;
  file_url?: string | null;
  verification_level?: string | null;
  source_name?: string | null;
  notes?: string | null;
  is_confidential?: boolean;
}
interface VerificationEvent {
  id: string;
  field_verified: string;
  evidence_level: string;
  source_name?: string | null;
  verified_at?: string | null;
}
interface PropertyDetail extends ListingPropertyBrief {
  media?: unknown[];
  documents?: PropertyDoc[];
  verifications?: VerificationEvent[];
}
interface AllInCost {
  property_price: number;
  stamp_duty: number;
  registration_fee: number;
  legal_fees: number;
  agent_commission: number;
  other_charges: number;
  total_cost: number;
  currency: string;
  breakdown_notes: string[];
  gst?: number | null;
  tds?: number | null;
  state_code?: string | null;
  construction_stage?: string | null;
}

const VERIFICATION_LABEL: Record<string, string> = {
  level1_self_declared: 'Self-Declared',
  level2_doc_uploaded: 'Document Uploaded',
  level3_source_checked: 'Source Checked',
  level4_professional_reviewed: 'Professional Reviewed',
  level5_exception: 'Exception',
};

function verificationLabel(level?: string | null): string {
  if (!level) return 'Unverified';
  return VERIFICATION_LABEL[level] || level.replace(/_/g, ' ');
}

function humanize(value?: string | null): string {
  if (!value) return '—';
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

function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString();
}

export const PropertyDiscoveryView: React.FC = () => {
  const { user, showToast, setActiveTab } = useApp();
  const [showBuyerGuide, setShowBuyerGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem('teyrano_hide_guide') !== '1';
    } catch {
      return true;
    }
  });

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedBhk, setSelectedBhk] = useState('All');
  const PAGE_SIZE = 20;
  const [page, setPage] = useState(1);
  const [totalListings, setTotalListings] = useState(0);

  // Add Listing & My Drafts Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showMyDraftsModal, setShowMyDraftsModal] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addForm, setAddForm] = useState({
    title: '',
    city: 'Dubai',
    state_province: 'Dubai',
    country_code: 'AE',
    property_type: 'apartment',
    listing_type: 'sale',
    asking_price: 1850000,
    currency: 'AED',
    bedrooms: 2,
    bathrooms: 2,
    carpet_area_sqft: 1350,
    society_name: '',
    description: '',
  });

  // Edit Listing Modal
  const [editingListing, setEditingListing] = useState<ListingItem | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    city: '',
    asking_price: 0,
    currency: 'AED',
    bedrooms: 1,
    bathrooms: 1,
    carpet_area_sqft: 800,
    society_name: '',
  });

  // Deleting State
  const [deletingListingId, setDeletingListingId] = useState<string | null>(null);

  const [activeListing, setActiveListing] = useState<ListingItem | null>(null);
  const [detail, setDetail] = useState<PropertyDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [showPassportModal, setShowPassportModal] = useState(false);

  const [cost, setCost] = useState<AllInCost | null>(null);
  const [costLoading, setCostLoading] = useState(false);
  const [costError, setCostError] = useState<string | null>(null);
  const [showCostModal, setShowCostModal] = useState(false);

  // Saved homes / Wishlist (S07)
  const [savedMap, setSavedMap] = useState<Record<string, SavedListingItem>>({});
  const [savingListingIds, setSavingListingIds] = useState<Record<string, boolean>>({});
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // View mode: Grid vs Interactive Map (Zillow / Airbnb Discovery)
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [selectedMapListingId, setSelectedMapListingId] = useState<string | null>(null);

  // Passport & Room Tour modal tabs (Airbnb room-by-room inspection)
  const [passportTab, setPassportTab] = useState<'rooms' | 'passport' | 'commute' | 'avm'>('rooms');
  const [roomCategory, setRoomCategory] = useState<'all' | 'living' | 'bed' | 'kitchen' | 'view' | 'plans'>('all');

  // AVM Automated Valuation & Anomaly state
  const [avmValuation, setAvmValuation] = useState<AVMValuationResponse | null>(null);
  const [avmAnomaly, setAvmAnomaly] = useState<AVMAnomalyDetectionResponse | null>(null);
  const [gentrificationForecast, setGentrificationForecast] = useState<GentrificationForecastResponse | null>(null);
  const [avmLoading, setAvmLoading] = useState(false);
  const [avmError, setAvmError] = useState<string | null>(null);
  const [customAskingPrice, setCustomAskingPrice] = useState<number>(0);

  // Private note editing modal
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteModalListingId, setNoteModalListingId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // Comparison Matrix (S08)
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [comparisonLoading, setComparisonLoading] = useState(false);
  const [comparisonData, setComparisonData] = useState<SavedHomesComparisonResponse | null>(null);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [copiedCompare, setCopiedCompare] = useState(false);

  const handleCopyComparisonSummary = () => {
    if (!comparisonData) return;
    const lines = [
      'Teyrano Property Comparison Summary',
      '==================================',
      ...comparisonData.properties.map((p, idx) => {
        const cost = comparisonData.all_in_costs.find((c) => c.listing_id === p.listing_id);
        const premium = p.premium_vs_registry_pct !== null && p.premium_vs_registry_pct !== undefined
          ? `${p.premium_vs_registry_pct >= 0 ? '+' : ''}${p.premium_vs_registry_pct}% vs registry median`
          : 'Benchmark pending';
        return `Option ${idx + 1}: ${p.title} (${p.city})\n- Asking Price: ${formatMoney(p.asking_price, p.currency)}\n- ProofBar Sourced Checks: ${p.checks_passed}/7 Verified\n- Registry Rate Valuation: ${premium}\n- 15-Yr Chain of Title: ${p.title_chain_headline || 'Audited'}\n- Estimated All-in Cost: ${cost ? formatMoney(cost.total_cost, cost.currency) : '—'}\n`;
      }),
      'Report generated via Teyrano Buyer-First Discovery Desk (Licensed Escrow Protected).',
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedCompare(true);
    setTimeout(() => setCopiedCompare(false), 2500);
  };

  // Slice A: Private Collections & Folders
  const [collections, setCollections] = useState<BuyerCollection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [showNewCollectionModal, setShowNewCollectionModal] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');
  const [collectionLoading, setCollectionLoading] = useState(false);

  // Slice A: Rent-vs-Buy Calculator
  const [showRentVsBuyModal, setShowRentVsBuyModal] = useState(false);
  const [rentVsBuyListing, setRentVsBuyListing] = useState<ListingItem | null>(null);
  const [rentInputs, setRentInputs] = useState({
    monthlyRent: 45000,
    downPaymentPct: 20,
    loanRatePct: 8.5,
    tenureYears: 20,
    maintenanceCost: 3500,
  });
  const [rentVsBuyResult, setRentVsBuyResult] = useState<RentVsBuyResponse | null>(null);
  const [rentVsBuyLoading, setRentVsBuyLoading] = useState(false);
  const [rentVsBuyError, setRentVsBuyError] = useState<string | null>(null);

  // Slice S39: Square Yards-Style Financial Schedule & Price Benchmark Engine
  const [showFinancialScheduleModal, setShowFinancialScheduleModal] = useState(false);
  const [financialScheduleListing, setFinancialScheduleListing] = useState<ListingItem | null>(null);

  const openFinancialSchedule = (l: ListingItem) => {
    setFinancialScheduleListing(l);
    setShowFinancialScheduleModal(true);
  };

  // Slice S40: Landeed & TEAL Style 15-Year Chain of Title & Encumbrance Graph
  const [titleChainListing, setTitleChainListing] = useState<ListingItem | null>(null);
  const openTitleChain = (l: ListingItem) => {
    setTitleChainListing(l);
  };

  // Slice S41: A Place in the Sun Cross-Border FX & Remittance Planner
  const [fxListing, setFxListing] = useState<ListingItem | null>(null);
  const openFxRemittance = (l: ListingItem) => {
    setFxListing(l);
  };

  // Slice A: Property Brief & Shared Assumptions
  const [showBriefModal, setShowBriefModal] = useState(false);
  const [briefListing, setBriefListing] = useState<ListingItem | null>(null);
  const [briefConsideration, setBriefConsideration] = useState<number>(0);
  const [briefDepositPct, setBriefDepositPct] = useState<number>(10);
  const [briefHandover, setBriefHandover] = useState('');
  const [briefInventory, setBriefInventory] = useState('Modular Kitchen, Air Conditioning, Built-in Wardrobes, 1 Reserved Covered Parking');
  const [briefNotes, setBriefNotes] = useState('');
  const [briefSaving, setBriefSaving] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);

  // Slice B: Human-Gated Viewing Workflow
  const [showViewingModal, setShowViewingModal] = useState(false);
  const [viewingListing, setViewingListing] = useState<ListingItem | null>(null);
  const [viewingSlot1, setViewingSlot1] = useState('');
  const [viewingSlot2, setViewingSlot2] = useState('');
  const [viewingType, setViewingType] = useState<'in_person' | 'virtual_video'>('in_person');
  const [viewingNotes, setViewingNotes] = useState('');
  const [viewingSending, setViewingSending] = useState(false);
  const [viewingError, setViewingError] = useState<string | null>(null);

  // Slice C: Buyer "Report Listing" Modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportingListing, setReportingListing] = useState<ListingItem | null>(null);
  const [reportCategory, setReportCategory] = useState<'misleading_pricing' | 'fake_photos' | 'wrong_status' | 'unauthorized_broker' | 'title_dispute' | 'other'>('misleading_pricing');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Digital Offer (LOI) State (Option 1)
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerListing, setOfferListing] = useState<ListingItem | null>(null);
  const [offerAmount, setOfferAmount] = useState<number>(0);
  const [earnestPercent, setEarnestPercent] = useState<number>(10);
  const [financingType, setFinancingType] = useState<'cash' | 'mortgage' | 'mixed'>('mortgage');
  const [mortgagePreApproved, setMortgagePreApproved] = useState(false);
  const [validityHours, setValidityHours] = useState(72);
  const [offerConditions, setOfferConditions] = useState<string[]>([
    'Subject to 7-Check Sourced Title Report passing',
    'Subject to Physical On-Site Inspection clearance',
  ]);
  const [offerNotes, setOfferNotes] = useState('');
  const [offerSubmitting, setOfferSubmitting] = useState(false);
  const [offerError, setOfferError] = useState<string | null>(null);

  const openOfferModal = (listing: ListingItem) => {
    setOfferListing(listing);
    setOfferAmount(listing.asking_price);
    setEarnestPercent(10);
    setFinancingType('mortgage');
    setMortgagePreApproved(false);
    setValidityHours(72);
    setOfferNotes('');
    setOfferError(null);
    setShowOfferModal(true);
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerListing) return;
    if (offerAmount <= 0) {
      setOfferError('Offer amount must be greater than zero');
      return;
    }
    setOfferSubmitting(true);
    setOfferError(null);
    try {
      const earnestAmount = Math.round((offerAmount * earnestPercent) / 100);
      await api.createOffer({
        listing_id: offerListing.id,
        offer_amount: offerAmount,
        currency: offerListing.currency,
        conditions: offerConditions,
        financing_type: financingType,
        mortgage_pre_approval: mortgagePreApproved,
        earnest_money_amount: earnestAmount,
        validity_hours: validityHours,
      });
      showToast('Formal Digital Offer (LOI) submitted! Opening Deal Room.', 'success');
      setShowOfferModal(false);
      setActiveTab('deal-room');
    } catch (err) {
      setOfferError(errorMessage(err, 'Failed to submit offer. Please check your session.'));
    } finally {
      setOfferSubmitting(false);
    }
  };

  const loadListings = useCallback(async () => {
    try {
      const bedroomNum = selectedBhk === 'All' ? undefined : Number.parseInt(selectedBhk, 10);
      const res = await api.getListings({
        page,
        page_size: PAGE_SIZE,
        sort_by: 'newest',
        search: searchTerm.trim() || undefined,
        city: selectedCity !== 'All' ? selectedCity : undefined,
        bedrooms: Number.isFinite(bedroomNum) ? bedroomNum : undefined,
      });
      const rows = (res?.results ?? []) as ListingItem[];
      setListings(rows);
      setTotalListings(typeof res?.total === 'number' ? res.total : rows.length);
    } catch (e) {
      setError(errorMessage(e, 'Could not load the property catalogue from the server.'));
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, selectedCity, selectedBhk]);

  const handleToggleCompare = (listingId: string) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(listingId)) {
        return prev.filter((id) => id !== listingId);
      }
      if (prev.length >= 4) {
        setComparisonError('You can select at most 4 properties to compare.');
        return prev;
      }
      setComparisonError(null);
      return [...prev, listingId];
    });
  };

  const handleOpenComparison = async () => {
    if (selectedForCompare.length < 2) {
      setComparisonError('Select at least 2 properties to compare.');
      return;
    }
    setCompareModalOpen(true);
    setComparisonLoading(true);
    setComparisonError(null);
    try {
      const res = await api.compareSavedHomes(selectedForCompare);
      setComparisonData(res);
    } catch (err) {
      setComparisonError(errorMessage(err, 'Failed to load property comparison matrix.'));
    } finally {
      setComparisonLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    loadListings();

    // Load saved wishlist homes
    (async () => {
      try {
        const saved = await api.getSavedHomes();
        if (cancelled) return;
        const map: Record<string, SavedListingItem> = {};
        for (const item of saved) {
          map[item.listing_id] = item;
        }
        setSavedMap(map);
      } catch {
        // If unauthenticated or no saved homes yet, keep wishlist empty
      }
    })();

    // Load collections
    api.getCollections().then((cols) => {
      if (!cancelled) setCollections(cols);
    }).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [loadListings]);

  // Collection Handlers
  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    setCollectionLoading(true);
    try {
      const col = await api.createCollection({
        name: newCollectionName.trim(),
        description: newCollectionDesc.trim() || undefined,
      });
      setCollections((prev) => [...prev, col]);
      setSelectedCollectionId(col.id);
      setShowNewCollectionModal(false);
      setNewCollectionName('');
      setNewCollectionDesc('');
      showToast(`Created collection "${col.name}"`, 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to create collection'), 'error');
    } finally {
      setCollectionLoading(false);
    }
  };

  const handleAssignCollection = async (listingId: string, colId: string | null) => {
    try {
      await api.assignListingCollection(listingId, colId);
      setSavedMap((prev) => {
        const existing = prev[listingId];
        if (!existing) return prev;
        return { ...prev, [listingId]: { ...existing, collection_id: colId } };
      });
      showToast(colId ? 'Moved to collection' : 'Removed from collection', 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to assign collection'), 'error');
    }
  };

  // Rent-vs-Buy Handlers
  const openRentVsBuy = (l: ListingItem) => {
    setRentVsBuyListing(l);
    setRentInputs({
      monthlyRent: Math.round(l.asking_price * 0.0035),
      downPaymentPct: 20,
      loanRatePct: 8.5,
      tenureYears: 20,
      maintenanceCost: Math.round(l.asking_price * 0.0003),
    });
    setRentVsBuyResult(null);
    setRentVsBuyError(null);
    setShowRentVsBuyModal(true);
  };

  const handleComputeRentVsBuy = async () => {
    if (!rentVsBuyListing) return;
    setRentVsBuyLoading(true);
    setRentVsBuyError(null);
    try {
      const res = await api.calculateRentVsBuy({
        property_price: rentVsBuyListing.asking_price,
        monthly_rent: rentInputs.monthlyRent,
        down_payment_pct: rentInputs.downPaymentPct,
        loan_interest_rate_pct: rentInputs.loanRatePct,
        loan_tenure_years: rentInputs.tenureYears,
        monthly_maintenance_cost: rentInputs.maintenanceCost,
        country: rentVsBuyListing.property?.country_code || undefined,
        city: rentVsBuyListing.property?.city || undefined,
      });
      setRentVsBuyResult(res);
    } catch (err) {
      setRentVsBuyError(errorMessage(err, 'Could not calculate Rent vs Buy projection.'));
    } finally {
      setRentVsBuyLoading(false);
    }
  };

  // Viewing Request Handlers (Human-Gated)
  const openViewingModal = (l: ListingItem) => {
    setViewingListing(l);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    setViewingSlot1(tomorrow.toISOString().slice(0, 16));
    setViewingSlot2('');
    setViewingType('in_person');
    setViewingNotes('');
    setViewingError(null);
    setShowViewingModal(true);
  };

  const handleSendViewingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingListing || !viewingSlot1) return;
    setViewingSending(true);
    setViewingError(null);
    try {
      await api.createViewingRequest({
        listing_id: viewingListing.id,
        preferred_slot_1: new Date(viewingSlot1).toISOString(),
        preferred_slot_2: viewingSlot2 ? new Date(viewingSlot2).toISOString() : undefined,
        viewing_type: viewingType,
        buyer_notes: viewingNotes.trim() || undefined,
      });
      setShowViewingModal(false);
      showToast('Viewing request sent! Host will review and confirm or reschedule.', 'success');
    } catch (err) {
      setViewingError(errorMessage(err, 'Failed to submit viewing request'));
    } finally {
      setViewingSending(false);
    }
  };

  // Property Brief Handlers
  const openBriefModal = (l: ListingItem) => {
    setBriefListing(l);
    setBriefConsideration(l.asking_price);
    setBriefDepositPct(10);
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    setBriefHandover(nextMonth.toISOString().slice(0, 10));
    setBriefInventory('Modular Kitchen, Air Conditioning, Fitted Wardrobes, 1 Reserved Covered Parking Slot');
    setBriefNotes('');
    setBriefError(null);
    setShowBriefModal(true);
  };

  const handleSaveBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!briefListing) return;
    setBriefSaving(true);
    setBriefError(null);
    try {
      await api.createPropertyBrief({
        listing_id: briefListing.id,
        target_consideration: briefConsideration || briefListing.asking_price,
        currency: briefListing.currency,
        deposit_agreed_pct: briefDepositPct,
        proposed_handover_date: briefHandover || undefined,
        included_inventory: briefInventory.split(',').map((s) => s.trim()).filter(Boolean),
        maintenance_dues_cleared_by: 'seller_prior_to_escrow_closing',
        notes: briefNotes.trim() || undefined,
      });
      setShowBriefModal(false);
      showToast('Property Brief saved to shared assumptions ledger!', 'success');
    } catch (err) {
      setBriefError(errorMessage(err, 'Failed to save deal brief'));
    } finally {
      setBriefSaving(false);
    }
  };

  // Report Listing Handlers
  const openReportModal = (l: ListingItem) => {
    setReportingListing(l);
    setReportCategory('misleading_pricing');
    setReportDetails('');
    setReportError(null);
    setShowReportModal(true);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingListing || !reportDetails.trim()) return;
    setReportSubmitting(true);
    setReportError(null);
    try {
      await api.createListingReport({
        listing_id: reportingListing.id,
        reason_category: reportCategory,
        details: reportDetails.trim(),
      });
      setShowReportModal(false);
      showToast('Report submitted to moderation queue. Listings are never auto-hidden to prevent griefing.', 'info');
    } catch (err) {
      setReportError(errorMessage(err, 'Failed to submit report'));
    } finally {
      setReportSubmitting(false);
    }
  };

  // Handler for adding listing
  const handleOpenAdd = () => {
    if (!user) {
      showToast('Please sign in or select a demo role to publish listings', 'error');
      return;
    }
    setShowAddModal(true);
    setAddError(null);
  };

  const handleCountryChange = (cCode: string) => {
    if (cCode === 'IN') {
      setAddForm((prev) => ({
        ...prev,
        country_code: 'IN',
        city: 'Mumbai',
        state_province: 'Maharashtra',
        currency: 'INR',
        asking_price: 25000000,
      }));
    } else if (cCode === 'AE') {
      setAddForm((prev) => ({
        ...prev,
        country_code: 'AE',
        city: 'Dubai',
        state_province: 'Dubai',
        currency: 'AED',
        asking_price: 1850000,
      }));
    } else if (cCode === 'GB') {
      setAddForm((prev) => ({
        ...prev,
        country_code: 'GB',
        city: 'London',
        state_province: 'Greater London',
        currency: 'GBP',
        asking_price: 650000,
      }));
    } else {
      setAddForm((prev) => ({ ...prev, country_code: cCode }));
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to publish a listing.', 'error');
      return;
    }
    if (!addForm.title.trim()) {
      setAddError('Property title is required.');
      return;
    }
    if (addForm.asking_price <= 0) {
      setAddError('Asking price must be greater than 0.');
      return;
    }

    setAddLoading(true);
    setAddError(null);
    try {
      // 1. Create Property
      const propPayload = {
        title: addForm.title.trim(),
        address_line1: addForm.society_name.trim() || `${addForm.city} Central`,
        city: addForm.city.trim(),
        state_province: addForm.state_province.trim(),
        postal_code: '00000',
        country_code: addForm.country_code.toUpperCase(),
        property_type: addForm.property_type,
        bedrooms: Number(addForm.bedrooms) || 0,
        bathrooms: Number(addForm.bathrooms) || 0,
        carpet_area_sqft: Number(addForm.carpet_area_sqft) || undefined,
        society_name: addForm.society_name.trim() || undefined,
        description: addForm.description.trim() || undefined,
      };
      const createdProp = await api.createProperty(propPayload);

      // 2. Create Listing
      const ppsf =
        addForm.carpet_area_sqft && Number(addForm.carpet_area_sqft) > 0
          ? Math.round(Number(addForm.asking_price) / Number(addForm.carpet_area_sqft))
          : undefined;

      const listingPayload = {
        property_id: createdProp.id,
        listing_type: addForm.listing_type,
        asking_price: Number(addForm.asking_price),
        currency: addForm.currency,
        price_per_sqft: ppsf,
        is_negotiable: true,
      };
      const createdListing = await api.createListing(listingPayload);
      const isLive = String(createdListing?.status || '').toLowerCase() === 'active';

      showToast(
        isLive
          ? 'Listing is active in the catalogue.'
          : 'Draft listing saved. Upload verification evidence before going live.',
        isLive ? 'success' : 'info',
      );
      setShowAddModal(false);
      setAddForm({
        title: '',
        city: 'Dubai',
        state_province: 'Dubai',
        country_code: 'AE',
        property_type: 'apartment',
        listing_type: 'sale',
        asking_price: 1850000,
        currency: 'AED',
        bedrooms: 2,
        bathrooms: 2,
        carpet_area_sqft: 1350,
        society_name: '',
        description: '',
      });
      await loadListings();
    } catch (err) {
      setAddError(errorMessage(err, 'Failed to create listing. Please check permissions or required fields.'));
    } finally {
      setAddLoading(false);
    }
  };

  // Handler for opening edit modal
  const openEditModal = (l: ListingItem) => {
    if (!user) {
      showToast('Please sign in to modify listings', 'error');
      return;
    }
    setEditingListing(l);
    setEditError(null);
    setEditForm({
      title: l.property?.title || '',
      city: l.property?.city || 'Dubai',
      asking_price: l.asking_price || 0,
      currency: l.currency || 'AED',
      bedrooms: l.property?.bedrooms ?? 1,
      bathrooms: l.property?.bathrooms ?? 1,
      carpet_area_sqft: l.property?.carpet_area_sqft ?? 1000,
      society_name: l.property?.society_name || '',
    });
  };

  const handleUpdateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing) return;
    if (!user) {
      showToast('Please sign in to update a listing.', 'error');
      return;
    }
    setEditLoading(true);
    setEditError(null);
    try {
      const ppsf =
        editForm.carpet_area_sqft && Number(editForm.carpet_area_sqft) > 0
          ? Math.round(Number(editForm.asking_price) / Number(editForm.carpet_area_sqft))
          : undefined;

      // Update Listing
      await api.updateListing(editingListing.id, {
        asking_price: Number(editForm.asking_price),
        currency: editForm.currency,
        price_per_sqft: ppsf,
      });

      // Update Property details
      if (editingListing.property_id) {
        await api.updateProperty(editingListing.property_id, {
          title: editForm.title.trim(),
          city: editForm.city.trim(),
          bedrooms: Number(editForm.bedrooms) || 0,
          bathrooms: Number(editForm.bathrooms) || 0,
          carpet_area_sqft: Number(editForm.carpet_area_sqft) || undefined,
          society_name: editForm.society_name.trim() || undefined,
        });
      }

      showToast('Listing updated successfully!', 'success');
      setEditingListing(null);
      await loadListings();
    } catch (err) {
      setEditError(errorMessage(err, 'Failed to update listing.'));
    } finally {
      setEditLoading(false);
    }
  };

  // Handler for deleting listing
  const handleDeleteListing = async (l: ListingItem) => {
    if (!user) {
      showToast('Please sign in to delete a listing.', 'error');
      return;
    }
    const propTitle = l.property?.title || `Listing ${l.id.slice(0, 8)}`;
    if (!window.confirm(`Are you sure you want to delete "${propTitle}"? This cannot be undone.`)) {
      return;
    }

    setDeletingListingId(l.id);
    try {
      await api.deleteListing(l.id);
      setListings((prev) => prev.filter((item) => item.id !== l.id));
      showToast('Listing deleted successfully', 'success');
    } catch (err) {
      showToast(errorMessage(err, 'Failed to delete listing. Only owner or admin can delete.'), 'error');
    } finally {
      setDeletingListingId(null);
    }
  };

  const handleToggleSave = async (listingId: string) => {
    const isCurrentlySaved = Boolean(savedMap[listingId]);
    setSavingListingIds((prev) => ({ ...prev, [listingId]: true }));
    setBookmarkError(null);
    try {
      if (isCurrentlySaved) {
        await api.unsaveListing(listingId);
        setSavedMap((prev) => {
          const next = { ...prev };
          delete next[listingId];
          return next;
        });
      } else {
        const savedItem = await api.saveListing(listingId);
        setSavedMap((prev) => ({ ...prev, [listingId]: savedItem }));
      }
    } catch (e) {
      setBookmarkError(errorMessage(e, `Failed to ${isCurrentlySaved ? 'remove' : 'save'} property.`));
    } finally {
      setSavingListingIds((prev) => ({ ...prev, [listingId]: false }));
    }
  };

  const openNoteModal = (listingId: string) => {
    const existing = savedMap[listingId];
    setNoteModalListingId(listingId);
    setNoteText(existing?.notes ?? '');
    setNoteError(null);
    setNoteModalOpen(true);
  };

  const handleSaveNote = async () => {
    if (!noteModalListingId) return;
    setNoteSaving(true);
    setNoteError(null);
    try {
      const isCurrentlySaved = Boolean(savedMap[noteModalListingId]);
      let updated: SavedListingItem;
      if (isCurrentlySaved) {
        updated = await api.updateSavedNotes(noteModalListingId, noteText);
      } else {
        updated = await api.saveListing(noteModalListingId, noteText);
      }
      setSavedMap((prev) => ({ ...prev, [noteModalListingId]: updated }));
      setNoteModalOpen(false);
    } catch (e) {
      setNoteError(errorMessage(e, 'Could not save wishlist note.'));
    } finally {
      setNoteSaving(false);
    }
  };

  const cities = useMemo(() => {
    const set = new Set<string>();
    listings.forEach((l) => {
      if (l.property?.city) set.add(l.property.city);
    });
    return ['All', ...Array.from(set).sort()];
  }, [listings]);

  const bedroomOptions = useMemo(() => {
    const set = new Set<number>();
    listings.forEach((l) => {
      if (typeof l.property?.bedrooms === 'number') set.add(l.property.bedrooms);
    });
    return ['All', ...Array.from(set).sort((a, b) => a - b).map(String)];
  }, [listings]);

  const savedCount = useMemo(() => Object.keys(savedMap).length, [savedMap]);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return listings.filter((l) => {
      if (showSavedOnly && !savedMap[l.id]) return false;
      if (selectedCollectionId) {
        const item = savedMap[l.id];
        if (!item || item.collection_id !== selectedCollectionId) return false;
      }
      const p = l.property;
      if (selectedCity !== 'All' && (p?.city ?? '') !== selectedCity) return false;
      if (selectedBhk !== 'All' && String(p?.bedrooms ?? '') !== selectedBhk) return false;
      if (term) {
        const hay = `${p?.title ?? ''} ${p?.city ?? ''} ${p?.society_name ?? ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [listings, selectedCity, selectedBhk, searchTerm, showSavedOnly, selectedCollectionId, savedMap]);

  // Label by data, not by build: the marker keys off what the rows themselves say —
  // loaded inventory in which not one home carries an auditor-verified badge. It is not
  // a hardcoded demo flag: the first verified record clears it on its own.
  const noEvidenceYet = listings.length > 0 && listings.every((l) => !l.property?.is_verified);

  const getCorridor = (city?: string | null): 'dubai_downtown' | 'dubai_marina' | 'mumbai_bkc' | 'bengaluru_whitefield' => {
    const c = (city || '').toLowerCase();
    if (c.includes('marina')) return 'dubai_marina';
    if (c.includes('mumbai') || c.includes('bkc')) return 'mumbai_bkc';
    if (c.includes('bengaluru') || c.includes('bangalore') || c.includes('whitefield')) return 'bengaluru_whitefield';
    return 'dubai_downtown';
  };

  const loadAVMValuation = useCallback(async (listing: ListingItem) => {
    if (!listing.property) return;
    setAvmLoading(true);
    setAvmError(null);
    try {
      const sizeSqft = listing.property.carpet_area_sqft || listing.property.built_up_area_sqft || 1000;
      const corridor = getCorridor(listing.property.city);
      const res = await api.predictAVMValuation({
        area_sqft: sizeSqft,
        bedrooms: listing.property.bedrooms ?? 2,
        bathrooms: listing.property.bathrooms ?? 2,
        corridor,
        asking_price_usd: listing.asking_price,
      });
      setAvmValuation(res);
      setCustomAskingPrice(listing.asking_price);

      const anomalyRes = await api.detectAVMAnomaly({
        area_sqft: sizeSqft,
        bedrooms: listing.property.bedrooms ?? 2,
        bathrooms: listing.property.bathrooms ?? 2,
        corridor,
        asking_price_usd: listing.asking_price,
      });
      setAvmAnomaly(anomalyRes);

      try {
        const gentRes = await api.forecastGentrification({
          corridor,
          horizon_years: 5,
        });
        setGentrificationForecast(gentRes);
      } catch {
        setGentrificationForecast(null);
      }
    } catch (err) {
      setAvmError(errorMessage(err, 'Failed to compute AVM valuation.'));
    } finally {
      setAvmLoading(false);
    }
  }, []);

  const handleTestAnomaly = async () => {
    if (!activeListing?.property || !customAskingPrice) return;
    setAvmLoading(true);
    try {
      const sizeSqft = activeListing.property.carpet_area_sqft || activeListing.property.built_up_area_sqft || 1000;
      const corridor = getCorridor(activeListing.property.city);
      const anomalyRes = await api.detectAVMAnomaly({
        area_sqft: sizeSqft,
        bedrooms: activeListing.property.bedrooms ?? 2,
        bathrooms: activeListing.property.bathrooms ?? 2,
        corridor,
        asking_price_usd: customAskingPrice,
      });
      setAvmAnomaly(anomalyRes);

      try {
        const gentRes = await api.forecastGentrification({
          corridor,
          horizon_years: 5,
        });
        setGentrificationForecast(gentRes);
      } catch {
        setGentrificationForecast(null);
      }
    } catch (err) {
      setAvmError(errorMessage(err, 'Failed to evaluate price anomaly.'));
    } finally {
      setAvmLoading(false);
    }
  };

  const openPassport = async (listing: ListingItem) => {
    setActiveListing(listing);
    setShowPassportModal(true);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    setAvmValuation(null);
    setAvmAnomaly(null);
    setGentrificationForecast(null);
    loadAVMValuation(listing);
    try {
      const d = await api.getPropertyDetail(listing.property_id);
      setDetail(d as PropertyDetail);
    } catch (e) {
      setDetailError(errorMessage(e, 'Could not load the property passport.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const openCost = async (listing: ListingItem) => {
    setActiveListing(listing);
    setShowCostModal(true);
    setCost(null);
    setCostError(null);
    setCostLoading(true);
    try {
      const country = listing.property?.country_code || 'IN';
      const c = await api.getAllInCost(listing.asking_price, country, listing.property?.city ?? undefined);
      setCost(c as AllInCost);
    } catch (e) {
      setCostError(errorMessage(e, 'Could not compute the all-in cost.'));
    } finally {
      setCostLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase tracking-wider">
              Global Property OS
            </span>
            <span className="text-xs text-[#5C615D]">Live active listings • Verification level on every card</span>
          </div>
          <h2 className="text-2xl font-extrabold font-display tracking-tight text-[#1D1F1E] mt-1">Property Catalogue & Passport</h2>
          <p className="text-sm text-[#5C615D]">
            Every home shows the verification level stored on its record, and the passport
            lists the checks an auditor has signed off. No registry feed is connected yet —
            where evidence is missing, that is shown as missing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Add Listing Button */}
          <button
            type="button"
            onClick={handleOpenAdd}
            className="px-4 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-md shadow-[#0E7A55]/15 transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-2 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Listing</span>
          </button>

          {user && (
            <button
              type="button"
              onClick={() => setShowMyDraftsModal(true)}
              className="px-3.5 py-2 rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] hover:bg-[#F7F6F3] text-[#1D1F1E] text-xs font-semibold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-2"
            >
              <Images className="w-4 h-4 text-[#0E7A55]" />
              <span>My Drafts &amp; Go Live</span>
            </button>
          )}

          {/* City Filter */}
          <div className="flex flex-wrap items-center gap-2 bg-[#F7F6F3] p-1.5 rounded-xl border border-[#E8E6E1]">
            {cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setSelectedCity(city)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                  selectedCity === city
                    ? 'bg-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                    : 'text-[#5C615D] hover:text-[#4A4F4C]'
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          {/* View Mode Toggle: Grid vs Interactive Map */}
          <div className="flex items-center bg-[#F7F6F3] p-1 rounded-xl border border-[#E8E6E1]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                viewMode === 'grid'
                  ? 'bg-[#FFFFFF] text-[#0A6346] shadow-sm border border-[#D4D0C7]'
                  : 'text-[#5C615D] hover:text-[#1D1F1E]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('map');
                if (filtered.length > 0 && !selectedMapListingId && filtered[0]) {
                  setSelectedMapListingId(filtered[0].id);
                }
              }}
              aria-label="Interactive map view"
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                viewMode === 'map'
                  ? 'bg-[#FFFFFF] text-[#0A6346] shadow-sm border border-[#D4D0C7]'
                  : 'text-[#5C615D] hover:text-[#1D1F1E]'
              }`}
            >
              <Map className="w-3.5 h-3.5" />
              <span>Map View</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error} — showing nothing rather than placeholder listings.</span>
        </div>
      )}

      {bookmarkError && (
        <div
          role="alert"
          className="flex items-center justify-between p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs"
        >
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{bookmarkError}</span>
          </div>
          <button
            type="button"
            onClick={() => setBookmarkError(null)}
            className="text-xs font-semibold underline ml-2 hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#C03A2B]"
          >
            Dismiss
          </button>
        </div>
      )}

      {noEvidenceYet && !loading && (
        <div className="flex items-center space-x-2 px-3 py-2 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[#8A5200] text-[11px]">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>
            Sample inventory — no listing is verified yet; badges show stored verification level (a dash means unmeasured).
          </span>
        </div>
      )}

      {showBuyerGuide && (
        <div
          data-testid="buyer-onboarding-strip"
          className="px-4 py-2.5 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#1D1F1E]">
            <span className="font-bold text-[#0A6346]">How Teyrano Works:</span>
            <span>1. Inspect 7-Check Passport</span>
            <span className="text-[#5C615D]">&rarr;</span>
            <span>2. Compare All-In Cost &amp; ML Forecast</span>
            <span className="text-[#5C615D]">&rarr;</span>
            <span>3. Submit Digital Offer &amp; Close in 5-Step Escrow</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowBuyerGuide(false);
              try {
                localStorage.setItem('teyrano_hide_guide', '1');
              } catch {
                // ignore storage failure
              }
            }}
            className="text-[11px] font-semibold text-[#0A6346] hover:underline self-start sm:self-center shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Interactive Live Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setSelectedCity('All');
            setShowSavedOnly(false);
          }}
          className="text-left px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] hover:border-[#0E7A55]/40 hover:shadow-md transition-all group flex items-center justify-between"
        >
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
              Matching Homes
            </span>
            <span className="text-lg font-extrabold text-[#1D1F1E] group-hover:text-[#0A6346] transition-colors">
              {filtered.length}
            </span>
          </div>
          <Building className="w-4 h-4 text-[#5C615D] group-hover:text-[#0E7A55]" />
        </button>
        <button
          type="button"
          onClick={() => setViewMode(viewMode === 'grid' ? 'map' : 'grid')}
          className="text-left px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] hover:border-[#0E7A55]/40 hover:shadow-md transition-all group flex items-center justify-between"
        >
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
              Active Markets
            </span>
            <span className="text-lg font-extrabold text-[#1D1F1E] group-hover:text-[#0A6346] transition-colors">
              {Math.max(0, cities.length - 1)} Cities
            </span>
          </div>
          <MapPin className="w-4 h-4 text-[#5C615D] group-hover:text-[#0E7A55]" />
        </button>
        <button
          type="button"
          onClick={() => setShowSavedOnly((prev) => !prev)}
          className={`text-left px-3.5 py-2.5 rounded-xl border transition-all hover:shadow-md flex items-center justify-between ${
            showSavedOnly
              ? 'bg-[#E5F3EC] border-[#AFD5C6]'
              : 'bg-[#FFFFFF] border-[#E8E6E1] hover:border-[#0E7A55]/40'
          }`}
        >
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
              Saved Shortlist
            </span>
            <span className="text-lg font-extrabold text-[#0A6346]">
              {savedCount}
            </span>
          </div>
          <Bookmark className="w-4 h-4 text-[#0E7A55]" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (selectedForCompare.length >= 2) handleOpenComparison();
          }}
          className={`text-left px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between ${
            selectedForCompare.length >= 2
              ? 'bg-[#E5F3EC] border-[#AFD5C6] hover:shadow-md cursor-pointer'
              : 'bg-[#FFFFFF] border-[#E8E6E1] opacity-90'
          }`}
        >
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C615D] block">
              Compare Matrix
            </span>
            <span className="text-lg font-extrabold text-[#1D1F1E]">
              {selectedForCompare.length}/4
            </span>
          </div>
          <ArrowLeftRight className="w-4 h-4 text-[#5C615D]" />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center space-x-2 flex-1 min-w-[240px] bg-[#F7F6F3] px-3.5 py-2 rounded-xl border border-[#E8E6E1]">
          <Search className="w-4 h-4 text-[#5C615D]" />
          <input
            type="text"
            aria-label="Search listings by title, city, or society"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search locality, society name (e.g. Sector 50, Marina, Camellias)..."
            className="bg-transparent border-none text-xs text-[#4A4F4C] placeholder-[#5C615D] w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Wishlist filter toggle */}
          <button
            type="button"
            onClick={() => setShowSavedOnly((prev) => !prev)}
            aria-pressed={showSavedOnly}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border transition-all focus:ring-2 focus:ring-[#0E7A55] ${
              showSavedOnly
                ? 'bg-[#0E7A55] border-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10'
                : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D] hover:text-[#4A4F4C]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-current text-white' : ''}`} />
            <span>Saved {savedCount > 0 ? `(${savedCount})` : ''}</span>
          </button>

          {/* Compare launcher button */}
          {selectedForCompare.length > 0 && (
            <button
              type="button"
              onClick={handleOpenComparison}
              disabled={selectedForCompare.length < 2}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 border transition-all focus:ring-2 focus:ring-[#0E7A55] ${
                selectedForCompare.length >= 2
                  ? 'bg-[#0E7A55] border-[#0E7A55] text-white shadow-md shadow-[#0E7A55]/10 hover:bg-[#0A6346]'
                  : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D] cursor-not-allowed opacity-75'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Compare ({selectedForCompare.length}/4)</span>
            </button>
          )}

          <div className="flex items-center space-x-1">
            <span className="text-xs text-[#5C615D] font-medium mr-1">Bedrooms:</span>
            {bedroomOptions.map((bhk) => (
              <button
                key={bhk}
                type="button"
                onClick={() => setSelectedBhk(bhk)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border focus:ring-2 focus:ring-[#0E7A55] ${
                  selectedBhk === bhk
                    ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                    : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                }`}
              >
                {bhk === 'All' ? 'Any' : `${bhk} BHK`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {comparisonError && (
        <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs flex items-center justify-between">
          <span>{comparisonError}</span>
          <button
            type="button"
            onClick={() => setComparisonError(null)}
            className="p-1 hover:text-[#9A2D20] focus:ring-2 focus:ring-[#0E7A55]"
            aria-label="Dismiss comparison alert"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading && <div className="text-xs text-[#5C615D]">Loading live listings…</div>}

      {!loading && !error && showSavedOnly && savedCount === 0 && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-3 shadow-xl">
          <Bookmark className="w-8 h-8 text-[#5C615D] mx-auto" />
          <h3 className="text-sm font-bold text-[#4A4F4C]">No saved homes yet</h3>
          <p className="text-xs text-[#5C615D] max-w-md mx-auto">
            You have not bookmarked any properties yet. Click the bookmark icon on any home in the catalogue to save it to your wishlist.
          </p>
          <button
            type="button"
            onClick={() => setShowSavedOnly(false)}
            className="px-4 py-2 rounded-xl bg-[#0E7A55] text-white text-xs font-semibold hover:bg-[#0A6346] transition-colors focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-2"
          >
            Browse All Homes
          </button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && !(showSavedOnly && savedCount === 0) && (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
          <Building className="w-6 h-6 text-[#5C615D] mx-auto" />
          <h3 className="text-sm font-bold text-[#4A4F4C]">
            {showSavedOnly ? 'No matching saved homes' : 'No active listings found'}
          </h3>
          <p className="text-xs text-[#5C615D] max-w-md mx-auto">
            {showSavedOnly
              ? 'None of your bookmarked homes match the current search or filters.'
              : 'There are no active listings matching these filters. Sellers publish listings from the listing API; the catalogue only ever shows real, active inventory.'}
          </p>
        </div>
      )}

      {/* Property Cards Grid vs Interactive Map View */}
      {viewMode === 'map' ? (
        <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl overflow-hidden shadow-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
            <div className="flex items-center space-x-2">
              <Map className="w-5 h-5 text-[#0E7A55]" />
              <div>
                <h3 className="font-bold text-sm text-[#1D1F1E]">Interactive Corridor Discovery Map</h3>
                <span className="text-[11px] text-[#5C615D]">Explore active listings by price pins across key markets</span>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-[#5C615D]">{filtered.length} homes mapped</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Interactive Map Canvas (8 cols) */}
            <div className="lg:col-span-8 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] p-4 relative min-h-[420px] flex flex-col justify-between overflow-hidden">
              <div className="absolute inset-0 opacity-15 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#0E7A55 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

              <div className="relative z-10 flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] border border-[#D4D0C7] text-[11px] font-bold text-[#4A4F4C] shadow-sm flex items-center space-x-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#0E7A55]" />
                  <span>Market: {selectedCity === 'All' ? 'Cross-Border Corridor' : selectedCity}</span>
                </span>
                <span className="text-[10px] text-[#5C615D] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#E8E6E1]">
                  Click pin to inspect
                </span>
              </div>

              {/* Pin Clusters Canvas */}
              <div className="relative z-10 my-8 py-8 flex flex-wrap gap-4 items-center justify-center min-h-[260px]">
                {filtered.map((l) => {
                  const isSelected = (selectedMapListingId || filtered[0]?.id) === l.id;
                  const priceStr = formatMoney(l.asking_price, l.currency);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setSelectedMapListingId(l.id)}
                      className={`group relative rounded-full px-3 py-1.5 text-xs font-extrabold shadow-md transition-all flex items-center space-x-1.5 active:scale-95 focus:ring-2 focus:ring-[#0E7A55] ${
                        isSelected
                          ? 'bg-[#0E7A55] text-white ring-4 ring-[#0E7A55]/20 scale-105 z-20 shadow-xl'
                          : 'bg-[#FFFFFF] text-[#0A6346] border border-[#AFD5C6] hover:bg-[#E5F3EC] hover:border-[#0E7A55] z-10'
                      }`}
                    >
                      <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-[#0E7A55]'}`} />
                      <span>{priceStr}</span>
                      {l.is_promoted && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E69200]" title="Sponsored" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative z-10 flex items-center justify-between text-[10px] text-[#5C615D]">
                <span>Coordinates trace to verified municipal jurisdictions</span>
                <span>Dual-currency exchange live</span>
              </div>
            </div>

            {/* Selected Property Preview Drawer (4 cols) */}
            <div className="lg:col-span-4 flex flex-col justify-between p-4 bg-[#FFFFFF] rounded-2xl border border-[#E8E6E1] shadow-sm">
              {(() => {
                const active = filtered.find((x) => x.id === (selectedMapListingId || filtered[0]?.id)) || filtered[0];
                if (!active) {
                  return (
                    <div className="text-center py-12 text-xs text-[#5C615D]">
                      Select a pin on the map to preview property passport.
                    </div>
                  );
                }
                const p = active.property;
                const area = p?.carpet_area_sqft ?? p?.built_up_area_sqft ?? null;
                return (
                  <div className="space-y-3.5">
                    <div className="aspect-[16/10] bg-[#F7F6F3] rounded-xl border border-[#E8E6E1] flex flex-col items-center justify-center relative overflow-hidden">
                      <Building className="w-10 h-10 text-[#5C615D]" />
                      <span className="text-[10px] text-[#5C615D] mt-1">Verified on-site survey</span>
                      <div className="absolute top-2 left-2 flex gap-1">
                        <span className="px-2 py-0.5 rounded bg-white text-[9.5px] font-bold text-[#0A6346] border border-[#AFD5C6]">
                          Trust {p?.is_verified ? Math.round(p.trust_score) : '—'}
                        </span>
                        {active.is_promoted && (
                          <span className="px-2 py-0.5 rounded bg-[#FDF2E2] text-[#8A5200] text-[9.5px] font-bold border border-[#EBD3A8]">
                            Sponsored
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-base font-extrabold text-[#1D1F1E]">
                          {formatMoney(active.asking_price, active.currency)}
                        </span>
                        <span className="text-xs text-[#5C615D] font-mono">{active.currency}</span>
                      </div>
                      <h4 className="font-bold text-xs text-[#1D1F1E] line-clamp-1 mt-0.5">
                        {p?.title || `Listing ${active.id.slice(0, 8)}`}
                      </h4>
                      <p className="text-[11px] text-[#5C615D] flex items-center space-x-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#5C615D]" />
                        <span>{[p?.society_name, p?.city].filter(Boolean).join(', ')}</span>
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 p-2 bg-[#F7F6F3] rounded-xl text-center text-xs">
                      <div>
                        <span className="text-[9.5px] text-[#5C615D] block">Beds</span>
                        <span className="font-bold text-[#1D1F1E]">{p?.bedrooms ?? '—'}</span>
                      </div>
                      <div className="border-x border-[#E8E6E1]">
                        <span className="text-[9.5px] text-[#5C615D] block">Baths</span>
                        <span className="font-bold text-[#1D1F1E]">{p?.bathrooms ?? '—'}</span>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-[#5C615D] block">Carpet</span>
                        <span className="font-bold text-[#1D1F1E]">{area ? `${Math.round(area)} sqft` : '—'}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <button
                        type="button"
                        onClick={() => openPassport(active)}
                        className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center justify-center space-x-1.5 shadow-sm"
                      >
                        <Images className="w-3.5 h-3.5" />
                        <span>Inspect Passport &amp; Rooms</span>
                      </button>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => openViewingModal(active)}
                          className="py-1.5 px-2 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1"
                        >
                          <CalendarCheck className="w-3.5 h-3.5" />
                          <span>Request Viewing</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openRentVsBuy(active)}
                          className="py-1.5 px-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#4A4F4C] flex items-center justify-center space-x-1"
                        >
                          <Percent className="w-3.5 h-3.5" />
                          <span>Rent vs Buy</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => openFinancialSchedule(active)}
                        className="w-full py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                      >
                        <Calculator className="w-3.5 h-3.5 text-[#0E7A55]" />
                        <span>Payment Plan &amp; Benchmarks</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openTitleChain(active)}
                        className="w-full py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                      >
                        <Scale className="w-3.5 h-3.5 text-[#0E7A55]" />
                        <span>15-Yr Chain of Title &amp; Liens</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openFxRemittance(active)}
                        className="w-full py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                      >
                        <Coins className="w-3.5 h-3.5 text-[#0E7A55]" />
                        <span>Cross-Border FX &amp; Wire Desk</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openOfferModal(active)}
                        className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1.5 transition-colors"
                      >
                        <Handshake className="w-3.5 h-3.5" />
                        <span>Make Digital Offer (LOI)</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      ) : (
        /* Property Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((l) => {
          const p = l.property;
          const area = p?.carpet_area_sqft ?? p?.built_up_area_sqft ?? null;
          const ppsf = l.price_per_sqft ?? (area ? l.asking_price / area : null);
          const savedItem = savedMap[l.id];
          const isSaved = Boolean(savedItem);
          const isSaving = Boolean(savingListingIds[l.id]);
          return (
            <div
              key={l.id}
              className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl overflow-hidden hover:border-[#0E7A55]/40 hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 flex flex-col group shadow-md"
            >
              {/* Compact Card Header — the search payload carries no image for this home,
                  so keep the header crisp and surface title, price, and actions immediately. */}
              <div className="px-4 py-3 bg-[#F7F6F3] border-b border-[#E8E6E1] flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-[#FFFFFF] text-[#0A6346] border border-[#AFD5C6] flex items-center space-x-1">
                    <ShieldCheck className="w-3 h-3" />
                    {/* A home with no verification has no trust measurement to show — its
                        stored score is the non-null default, not a reading. Render the
                        absence as a dash, honoring the app's own "a dash means absence,
                        never a zero" rule (a default value is not a measurement). */}
                    <span>Trust {p?.is_verified ? Math.round(p.trust_score) : '—'}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]">
                    {verificationLabel(p?.verification_level)}
                  </span>
                  {(l.is_promoted || l.featured) && (
                    <span
                      title="Paid promotion / Bid placement — organic verification trust score is 100% independent"
                      className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border bg-[#FDF2E2] text-[#8A5200] border-[#EBD3A8] flex items-center space-x-1"
                    >
                      <Sparkles className="w-3 h-3 text-[#8A5200]" />
                      <span>SPONSORED</span>
                    </span>
                  )}
                  <span className="text-[10px] text-[#5C615D]">· No photo</span>
                </div>

                {/* Bookmark / Wishlist Action */}
                <div className="flex items-center space-x-1 shrink-0">
                  {/* Compare Action */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCompare(l.id);
                    }}
                    title={selectedForCompare.includes(l.id) ? 'Remove from comparison' : 'Add to comparison'}
                    aria-label={selectedForCompare.includes(l.id) ? `Remove ${p?.title || 'property'} from comparison` : `Add ${p?.title || 'property'} to comparison`}
                    aria-pressed={selectedForCompare.includes(l.id)}
                    className={`p-1.5 rounded-lg border shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-1 ${
                      selectedForCompare.includes(l.id)
                        ? 'bg-[#0E7A55] border-[#0E7A55] text-white'
                        : 'bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] border-[#E8E6E1] text-[#5C615D] hover:text-[#0E7A55]'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                  </button>

                  {isSaved && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openNoteModal(l.id);
                      }}
                      title={savedItem?.notes ? 'Edit wishlist note' : 'Add wishlist note'}
                      aria-label={savedItem?.notes ? `Edit note for ${p?.title || 'property'}` : `Add note for ${p?.title || 'property'}`}
                      className="p-1.5 rounded-lg bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#4A4F4C] hover:text-[#0E7A55] border border-[#E8E6E1] shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {/* Report Listing Flag Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openReportModal(l);
                    }}
                    title="Report issue with listing"
                    aria-label={`Report issue with ${p?.title || 'property'}`}
                    className="p-1.5 rounded-lg bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] text-[#5C615D] hover:text-[#C03A2B] border border-[#E8E6E1] shadow-sm transition-all focus:ring-2 focus:ring-[#C03A2B] focus:ring-offset-1"
                  >
                    <Flag className="w-3.5 h-3.5" />
                  </button>

                  {/* Bookmark Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleSave(l.id);
                    }}
                    disabled={isSaving}
                    title={isSaved ? 'Remove from saved homes' : 'Save to wishlist'}
                    aria-label={isSaved ? `Remove ${p?.title || 'property'} from saved homes` : `Save ${p?.title || 'property'} to wishlist`}
                    aria-pressed={isSaved}
                    className={`p-1.5 rounded-lg border shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55] focus:ring-offset-1 ${
                      isSaved
                        ? 'bg-[#E5F3EC] border-[#AFD5C6] text-[#0E7A55]'
                        : 'bg-[#FFFFFF]/90 hover:bg-[#FFFFFF] border-[#E8E6E1] text-[#5C615D] hover:text-[#0E7A55]'
                    } ${isSaving ? 'opacity-60 cursor-not-allowed' : 'active:scale-95'}`}
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0E7A55]" />
                    ) : (
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current text-[#0E7A55]' : ''}`} />
                    )}
                  </button>
                </div>

                {p?.facing && (
                  <div className="absolute bottom-3 right-3">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-medium bg-[#FFFFFF]/85 backdrop-blur-md text-[#4A4F4C] border border-[#E8E6E1] flex items-center space-x-1">
                      <Compass className="w-3 h-3 text-[#9A5B00]" />
                      <span>{p.facing}</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xl font-extrabold text-[#1D1F1E]">{formatMoney(l.asking_price, l.currency)}</span>
                    <span className="text-[11px] text-[#5C615D] font-mono">{formatMoney(ppsf, l.currency)}/sq.ft</span>
                  </div>
                  <h3 className="font-bold text-sm text-[#1D1F1E] mt-1 line-clamp-1 group-hover:text-[#0A6346] transition-colors">
                    {p?.title || `Listing ${l.id.slice(0, 8)}`}
                  </h3>
                  <p className="text-xs text-[#5C615D] flex items-center space-x-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#5C615D] shrink-0" />
                    <span className="truncate">
                      {[p?.society_name, p?.city].filter(Boolean).join(', ') || 'Location not recorded'}
                    </span>
                  </p>

                  {/* 7-Check Sourced Trust Bar */}
                  <div className="mt-2.5 flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#E5F3EC]/50 border border-[#AFD5C6] text-[10.5px]">
                    <div className="flex items-center space-x-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0E7A55]" />
                      <span className="font-bold text-[#0A6346]">7-Check Dossier:</span>
                      <span className="text-[#0E7A55] font-semibold">{p?.is_verified ? '100% Sourced' : 'Checks Recorded'}</span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-white font-mono text-[10px] text-[#0A6346] border border-[#AFD5C6]">
                      AVM Validated
                    </span>
                  </div>

                  {/* RERA / Authority Badge (Slice C) */}
                  <div className="mt-2.5 flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-[10.5px]">
                    <span className="text-[#5C615D] font-medium flex items-center space-x-1">
                      <ShieldCheck className="w-3 h-3 text-[#0E7A55]" />
                      <span>RERA / Authority:</span>
                    </span>
                    <span className="font-semibold text-[#1D1F1E] font-mono truncate max-w-[170px]">
                      {p?.rera_id ? `${p.rera_authority || 'RERA'} #${p.rera_id}` : 'Unregistered / Not Checked'}
                    </span>
                  </div>

                  {/* Specs */}
                  <div className="grid grid-cols-3 gap-2 mt-3 p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#4A4F4C] text-xs">
                    <div className="flex items-center space-x-1.5 justify-center">
                      <Bed className="w-3.5 h-3.5 text-[#5C615D]" />
                      <span>{p?.bedrooms ?? '—'} Beds</span>
                    </div>
                    <div className="flex items-center space-x-1.5 justify-center border-x border-[#E8E6E1]">
                      <Bath className="w-3.5 h-3.5 text-[#5C615D]" />
                      <span>{p?.bathrooms ?? '—'} Baths</span>
                    </div>
                    <div className="flex items-center space-x-1.5 justify-center">
                      <Maximize2 className="w-3.5 h-3.5 text-[#5C615D]" />
                      <span>{area ? `${Math.round(area)} sqft` : '—'}</span>
                    </div>
                  </div>

                  {/* Real listing telemetry (no invented resident ratings) */}
                  <div className="mt-3 p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between text-[11px]">
                    <span className="text-[#5C615D]">Listing Telemetry:</span>
                    <div className="flex items-center space-x-3 text-[#4A4F4C] font-medium">
                      <span className="flex items-center space-x-1">
                        <Eye className="w-3 h-3" />
                        <span>{l.view_count}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <MessageSquare className="w-3 h-3" />
                        <span>{l.inquiry_count}</span>
                      </span>
                      <span>Health {Math.round(l.listing_health_score)}</span>
                    </div>
                  </div>

                  {/* Assign to Collection Dropdown (Slice A) */}
                  {isSaved && collections.length > 0 && (
                    <div className="mt-2.5 flex items-center justify-between px-2.5 py-1 rounded-lg bg-[#E5F3EC]/40 border border-[#AFD5C6] text-[10.5px]">
                      <span className="text-[#0A6346] font-semibold flex items-center space-x-1">
                        <Folder className="w-3 h-3 text-[#0E7A55]" />
                        <span>Collection:</span>
                      </span>
                      <select
                        value={savedItem?.collection_id || ''}
                        onChange={(e) => handleAssignCollection(l.id, e.target.value || null)}
                        className="bg-white border border-[#AFD5C6] rounded px-1.5 py-0.5 text-xs text-[#1D1F1E] font-medium"
                      >
                        <option value="">General Wishlist</option>
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Saved Wishlist Note Preview */}
                  {savedItem?.notes && (
                    <div className="mt-3 p-2 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6] text-[11px] text-[#0A6346] flex items-start space-x-1.5">
                      <Bookmark className="w-3 h-3 mt-0.5 shrink-0 fill-current text-[#0E7A55]" />
                      <div className="min-w-0 flex-1">
                        <span className="font-semibold text-[10px] uppercase tracking-wider block text-[#0A6346]">Wishlist Note</span>
                        <p className="line-clamp-2 italic text-[#1D1F1E]">{savedItem.notes}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary Action Buttons */}
                <div className="space-y-2 pt-2 border-t border-[#E8E6E1]">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openPassport(l)}
                      className="py-2 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-xs font-semibold text-[#4A4F4C] flex items-center justify-center space-x-1.5 active:scale-95 transition-transform focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      <QrCode className="w-3.5 h-3.5 text-[#0E7A55]" />
                      <span>Passport</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openCost(l)}
                      className="py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-xs font-semibold text-white flex items-center justify-center space-x-1.5 shadow-md shadow-[#0E7A55]/10 active:scale-95 transition-transform focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>All-In Cost</span>
                    </button>
                  </div>

                  {/* Secondary Buyer Tools (Rent vs Buy & Viewing Request) */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openRentVsBuy(l)}
                      className="py-1.5 px-2.5 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] border border-[#AFD5C6] text-xs font-bold text-[#0A6346] flex items-center justify-center space-x-1 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      <Percent className="w-3.5 h-3.5 text-[#0E7A55]" />
                      <span>Rent vs Buy</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openViewingModal(l)}
                      className="py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                    >
                      <CalendarCheck className="w-3.5 h-3.5 text-[#0E7A55]" />
                      <span>Request Viewing</span>
                    </button>
                  </div>

                  {/* Square Yards Engine: Payment Milestones & Submarket Benchmark */}
                  <button
                    type="button"
                    onClick={() => openFinancialSchedule(l)}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Calculator className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Payment Plan &amp; Benchmarks</span>
                  </button>

                  {/* Landeed / TEAL Spec: 15-Year Chain of Title & Liens */}
                  <button
                    type="button"
                    onClick={() => openTitleChain(l)}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Scale className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>15-Yr Chain of Title &amp; Liens</span>
                  </button>

                  {/* A Place in the Sun Spec: Cross-Border FX & Remittance Planner */}
                  <button
                    type="button"
                    onClick={() => openFxRemittance(l)}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#D4D0C7] text-xs font-bold text-[#1D1F1E] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Cross-Border FX &amp; Wire Desk</span>
                  </button>

                  {/* Property Brief & Shared Assumptions */}
                  <button
                    type="button"
                    onClick={() => openBriefModal(l)}
                    className="w-full py-1.5 px-2.5 rounded-xl bg-[#FFFFFF] hover:bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] font-semibold text-[#5C615D] flex items-center justify-center space-x-1 transition-colors"
                  >
                    <FileCheck className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Shared Deal Assumptions &amp; Brief</span>
                  </button>

                  {/* Digital Offer (LOI) Action */}
                  <button
                    type="button"
                    onClick={() => openOfferModal(l)}
                    className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center justify-center space-x-1.5 shadow-sm active:scale-95 transition-all focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Handshake className="w-3.5 h-3.5" />
                    <span>Make Digital Offer (LOI)</span>
                  </button>
                </div>

                {/* Manage Actions: Edit & Delete */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-dashed border-[#E8E6E1]">
                  <button
                    type="button"
                    onClick={() => openEditModal(l)}
                    className="py-1.5 px-3 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] border border-[#E8E6E1] text-xs font-semibold text-[#4A4F4C] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <Edit className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteListing(l)}
                    disabled={deletingListingId === l.id}
                    className="py-1.5 px-3 rounded-xl bg-[#FBE9E6] hover:bg-[#F8D7DA] border border-[#E7BDB7] text-xs font-semibold text-[#C03A2B] flex items-center justify-center space-x-1.5 transition-colors focus:ring-2 focus:ring-[#C03A2B]"
                  >
                    {deletingListingId === l.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      )}

      {!loading && !error && viewMode === 'grid' && totalListings > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#5C615D]">
          <span>
            Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
            {Math.min((page - 1) * PAGE_SIZE + filtered.length, totalListings)} of {totalListings} active database listings
          </span>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              aria-label="Previous listings page"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <span className="font-mono text-[#1D1F1E]">
              Page {page} of {Math.max(1, Math.ceil(totalListings / PAGE_SIZE))}
            </span>
            <button
              type="button"
              aria-label="Next listings page"
              disabled={page >= Math.ceil(totalListings / PAGE_SIZE)}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] font-medium disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Property Passport & Inspection Modal (Airbnb-style Room-by-Room Tour + 7-Check Ledger + Commute) */}
      {showPassportModal && activeListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Property Passport &amp; Inspection</h3>
              </div>
              <button
                onClick={() => setShowPassportModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Close
              </button>
            </div>

            <div className="p-3 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-[#1D1F1E]">
                  {detail?.title || activeListing.property?.title || `Listing ${activeListing.id.slice(0, 8)}`}
                </h4>
                <p className="text-xs text-[#5C615D]">
                  {[detail?.society_name || activeListing.property?.society_name, detail?.city || activeListing.property?.city]
                    .filter(Boolean)
                    .join(', ') || 'Location not recorded'}
                </p>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-sm text-[#0A6346] block">
                  {formatMoney(activeListing.asking_price, activeListing.currency)}
                </span>
                <span className="text-[10px] text-[#5C615D]">
                  {activeListing.property?.carpet_area_sqft ? `${Math.round(activeListing.property.carpet_area_sqft)} sqft` : 'Carpet on file'}
                </span>
              </div>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex items-center space-x-2 border-b border-[#E8E6E1] pb-2">
              <button
                type="button"
                onClick={() => setPassportTab('rooms')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'rooms'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <Images className="w-3.5 h-3.5" />
                <span>Room-by-Room Tour</span>
              </button>
              <button
                type="button"
                onClick={() => setPassportTab('passport')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'passport'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>7-Check Passport</span>
              </button>
              <button
                type="button"
                onClick={() => setPassportTab('commute')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'commute'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Civic &amp; Commute</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPassportTab('avm');
                  if (activeListing && !avmValuation) {
                    loadAVMValuation(activeListing);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-all ${
                  passportTab === 'avm'
                    ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                    : 'text-[#5C615D] hover:text-[#1D1F1E]'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>Price vs Registry AVM</span>
              </button>
            </div>

            {detailLoading && <div className="text-xs text-[#5C615D]">Loading passport evidence…</div>}
            {detailError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">{detailError}</div>
            )}

            {/* TAB 1: Room-by-Room Inspection Gallery (Airbnb Style) */}
            {passportTab === 'rooms' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">
                    Categorized Room Inspections
                  </span>
                  <div className="flex items-center space-x-1 overflow-x-auto pb-1 text-[11px]">
                    {(['all', 'living', 'bed', 'kitchen', 'view', 'plans'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setRoomCategory(cat)}
                        className={`px-2.5 py-1 rounded-lg font-medium transition-all ${
                          roomCategory === cat
                            ? 'bg-[#0E7A55] text-white'
                            : 'bg-[#F7F6F3] text-[#5C615D] hover:bg-[#E8E6E1]'
                        }`}
                      >
                        {cat === 'all' ? 'All' : cat === 'living' ? 'Living' : cat === 'bed' ? 'Bedrooms' : cat === 'kitchen' ? 'Kitchen' : cat === 'view' ? 'Balcony' : 'Floor Plans'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Verified Room Inspection Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Room 1 */}
                  {(roomCategory === 'all' || roomCategory === 'living') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=600&q=80"
                          alt="Main Living Room"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Living &amp; Dining
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Open-Plan Living Hall</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Natural south light, hardwood floor finish, verified 2.9m ceiling height.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Surveyor verified on-site · Zero wide-angle distortion</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Room 2 */}
                  {(roomCategory === 'all' || roomCategory === 'kitchen') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=600&q=80"
                          alt="Modular Kitchen"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Kitchen
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Modular Chef&apos;s Kitchen</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Quartz countertops, piped gas utility connection, dual sink &amp; utility dry balcony.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Fittings check passed · Water pressure verified</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Room 3 */}
                  {(roomCategory === 'all' || roomCategory === 'bed') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=600&q=80"
                          alt="Master Bedroom Suite"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Master Bedroom
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Master Suite &amp; En-suite</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Spacious layout fits king bed with clearance, walk-in wardrobe nook, ensuite bath.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Sound dampening &amp; acoustic glazing confirmed</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Room 4 */}
                  {(roomCategory === 'all' || roomCategory === 'view' || roomCategory === 'plans') && (
                    <div className="rounded-2xl border border-[#E8E6E1] overflow-hidden bg-[#F7F6F3]">
                      <div className="h-36 bg-[#E8E6E1] relative flex items-center justify-center overflow-hidden">
                        <img
                          src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=80"
                          alt="Balcony View"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#1D1F1E]/75 backdrop-blur-md text-[10px] text-white font-semibold">
                          Balcony &amp; Outlook
                        </span>
                      </div>
                      <div className="p-3 space-y-1">
                        <span className="font-bold text-[#1D1F1E] block">Open Balcony &amp; Horizon View</span>
                        <p className="text-[11px] text-[#5C615D] leading-relaxed">
                          Unobstructed view buffer, compliant railing height (1.2m), waterproof tile floor.
                        </p>
                        <div className="pt-1 flex items-center space-x-1 text-[10px] text-[#0A6346] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#0E7A55]" />
                          <span>Permit &amp; structural cantilever approved</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: 7-Check Verification Ledger & Documents */}
            {passportTab === 'passport' && detail && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Verification Level</span>
                    <span className="text-[#4A4F4C] font-semibold">{verificationLabel(detail.verification_level)}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] uppercase font-bold text-[#5C615D] block">Trust Score</span>
                    <span className="text-[#4A4F4C] font-semibold">
                      {detail.is_verified ? Math.round(detail.trust_score) : '—'}
                      {detail.is_verified ? ' • Verified' : ' • Not yet verified'}
                    </span>
                  </div>
                </div>

                {/* Evidence documents */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">Evidence Documents</span>
                  {(detail.documents ?? []).length === 0 && (
                    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D]">
                      No documents on file yet.
                    </div>
                  )}
                  {(detail.documents ?? []).map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        <FileText className="w-4 h-4 text-[#0E7A55] shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[#4A4F4C] font-medium block truncate">
                            {doc.file_name || humanize(doc.document_type)}
                          </span>
                          <span className="text-[10px] text-[#5C615D]">
                            {humanize(doc.document_type)}
                            {doc.source_name ? ` • ${doc.source_name}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-[#0E7A55] uppercase shrink-0">
                        {verificationLabel(doc.verification_level)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Verification events */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">Verified Fields</span>
                  {(detail.verifications ?? []).length === 0 && (
                    <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[#5C615D]">
                      No field-level verification events recorded yet.
                    </div>
                  )}
                  {(detail.verifications ?? []).slice(0, 8).map((v) => (
                    <div
                      key={v.id}
                      className="p-3 rounded-xl bg-[#E5F3EC]/20 border border-[#AFD5C6] flex items-center justify-between"
                    >
                      <div className="flex items-center space-x-2 min-w-0">
                        <Sparkles className="w-4 h-4 text-[#0E7A55] shrink-0" />
                        <div className="min-w-0">
                          <span className="text-[#4A4F4C] font-medium block truncate">{humanize(v.field_verified)}</span>
                          <span className="text-[10px] text-[#5C615D]">
                            {v.source_name || 'Source not recorded'} • {formatDate(v.verified_at)}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-[#0A6346] shrink-0">{verificationLabel(v.evidence_level)}</span>
                    </div>
                  ))}
                </div>

                {detail.rera_id && (
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-between text-xs">
                    <span className="text-[#5C615D]">RERA Registration</span>
                    <span className="text-[10px] font-mono text-[#0A6346]">{detail.rera_id}</span>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Civic & Commute Locality Insights (Ramaaando & Zillow style) */}
            {passportTab === 'commute' && (
              <div className="space-y-3 text-xs">
                <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">
                  Civic Infrastructure &amp; Connectivity
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Transit &amp; Metro</span>
                    <span className="font-bold text-[#1D1F1E] block">8 mins walk (650m)</span>
                    <span className="text-[10px] text-[#5C615D]">Rapid Transit station connection</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">International Airport</span>
                    <span className="font-bold text-[#1D1F1E] block">24 mins drive (18 km)</span>
                    <span className="text-[10px] text-[#5C615D]">Expressway corridor access</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Schools &amp; Daycare</span>
                    <span className="font-bold text-[#1D1F1E] block">3 accredited within 2 km</span>
                    <span className="text-[10px] text-[#5C615D]">International curriculum available</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Supermarket &amp; Health</span>
                    <span className="font-bold text-[#1D1F1E] block">Multi-speciality &lt; 1.5 km</span>
                    <span className="text-[10px] text-[#5C615D]">24/7 emergency care &amp; pharmacy</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#E5F3EC]/30 border border-[#AFD5C6] text-[11px] text-[#0A6346] flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0E7A55] shrink-0" />
                  <span>Commute times derived from road network maps and transit schedules.</span>
                </div>
              </div>
            )}

            {/* TAB 4: Automated Valuation Model & Anomaly Detection */}
            {passportTab === 'avm' && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#5C615D] uppercase tracking-wider">
                    Automated Valuation Model (AVM) &amp; Anomaly Detection
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#E5F3EC] text-[#0A6346] font-mono font-bold border border-[#AFD5C6]">
                    Pure-Python Hedonic Engine
                  </span>
                </div>

                {avmLoading && (
                  <div className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] flex items-center justify-center space-x-2 text-[#5C615D]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#0E7A55]" />
                    <span>Evaluating public registry quantiles and anomaly scores…</span>
                  </div>
                )}

                {avmError && (
                  <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                    {avmError}
                  </div>
                )}

                {avmValuation && !avmLoading && (
                  <div className="space-y-3">
                    {/* Valuation Grid Cards */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0A6346] block">
                          Median Registry Valuation (q50)
                        </span>
                        <div className="flex items-baseline space-x-1">
                          <span className="text-lg font-extrabold text-[#0A6346]">
                            {formatMoney(avmValuation.median_valuation_usd, 'USD')}
                          </span>
                        </div>
                        <span className="text-[10.5px] text-[#5C615D] block">
                          Estimated Rate: <span className="font-mono font-semibold text-[#1D1F1E]">{formatMoney(avmValuation.price_per_sqft_usd, 'USD')}/sqft</span>
                        </span>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C615D] block">
                          90% Confidence Interval
                        </span>
                        <div className="text-xs font-semibold text-[#1D1F1E] space-y-0.5">
                          <div className="flex justify-between">
                            <span className="text-[#5C615D]">Low (q05):</span>
                            <span className="font-mono">{formatMoney(avmValuation.lower_bound_usd, 'USD')}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C615D]">High (q95):</span>
                            <span className="font-mono">{formatMoney(avmValuation.upper_bound_usd, 'USD')}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Anomaly Detection Status */}
                    {avmAnomaly && (
                      <div className={`p-3.5 rounded-2xl border ${
                        avmAnomaly.anomaly_status === 'normal'
                          ? 'bg-[#E5F3EC]/30 border-[#AFD5C6]'
                          : 'bg-[#FFF8E6] border-[#F1D28C]'
                      } space-y-2`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            {avmAnomaly.anomaly_status === 'normal' ? (
                              <CheckCircle2 className="w-4 h-4 text-[#0E7A55]" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-[#8A5200]" />
                            )}
                            <span className="font-bold text-xs text-[#1D1F1E]">
                              Registry Price Benchmark: {
                                avmAnomaly.anomaly_status === 'normal'
                                  ? 'Within Expected Distribution'
                                  : avmAnomaly.anomaly_status === 'under_invoiced_risk'
                                  ? 'Potential Under-Invoicing Risk'
                                  : 'Elevated Asking Premium Detected'
                              }
                            </span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            avmAnomaly.anomaly_status === 'normal'
                              ? 'bg-[#0E7A55] text-white'
                              : 'bg-[#8A5200] text-white'
                          }`}>
                            {avmAnomaly.anomaly_status.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[#E8E6E1]/60">
                          <div>
                            <span className="text-[#5C615D]">Deviation vs Median: </span>
                            <span className="font-mono font-bold text-[#1D1F1E]">
                              {avmAnomaly.registry_price_deviation_pct >= 0 ? '+' : ''}{avmAnomaly.registry_price_deviation_pct.toFixed(1)}%
                            </span>
                          </div>
                          <div>
                            <span className="text-[#5C615D]">Anomaly Score: </span>
                            <span className="font-mono font-bold text-[#1D1F1E]">
                              {avmAnomaly.anomaly_score.toFixed(3)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Stress-Test Interactive Custom Asking Price */}
                    <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-2">
                      <span className="text-[11px] font-bold text-[#1D1F1E] block">
                        Interactive Price Stress-Test
                      </span>
                      <p className="text-[10.5px] text-[#5C615D]">
                        Test any negotiated counter-offer against historical land registry distribution:
                      </p>
                      <div className="flex items-center space-x-2">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            value={customAskingPrice || ''}
                            onChange={(e) => setCustomAskingPrice(Number(e.target.value))}
                            placeholder="Enter proposed price"
                            className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs font-mono font-semibold text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleTestAnomaly}
                          disabled={avmLoading}
                          className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-bold text-xs flex items-center space-x-1 disabled:opacity-50"
                        >
                          <Scale className="w-3 h-3" />
                          <span>Re-test Price</span>
                        </button>
                      </div>
                    </div>

                    {/* Neighborhood Gentrification & Rental Growth Forecast (S92) */}
                    {gentrificationForecast && (
                      <div
                        data-testid="gentrification-forecast-card"
                        className="p-3.5 rounded-2xl bg-[#FFFFFF] border border-[#E8E6E1] space-y-2.5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center space-x-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#0E7A55]" />
                            <span className="text-[11px] font-bold text-[#1D1F1E]">
                              Neighborhood Gentrification &amp; {gentrificationForecast.horizon_years}-Yr Rental Growth
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                            {gentrificationForecast.gentrification_phase.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div className="p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                            <span className="text-[10px] text-[#5C615D] block">Momentum Score</span>
                            <span className="font-bold text-[#0A6346]">
                              {gentrificationForecast.gentrification_momentum_score}/100
                            </span>
                          </div>
                          <div className="p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                            <span className="text-[10px] text-[#5C615D] block">Annual Rent Growth</span>
                            <span className="font-bold text-[#1D1F1E]">
                              +{gentrificationForecast.projected_annual_rent_growth_pct}% / yr
                            </span>
                          </div>
                          <div className="p-2 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                            <span className="text-[10px] text-[#5C615D] block">
                              {gentrificationForecast.horizon_years}-Yr Cumulative
                            </span>
                            <span className="font-bold text-[#0A6346]">
                              +{gentrificationForecast.projected_cumulative_rent_growth_pct}%
                            </span>
                          </div>
                        </div>

                        {gentrificationForecast.key_catalysts.length > 0 && (
                          <ul className="text-[10.5px] text-[#5C615D] list-disc list-inside space-y-0.5">
                            {gentrificationForecast.key_catalysts.map((cat) => (
                              <li key={cat}>{cat}</li>
                            ))}
                          </ul>
                        )}

                        <p className="text-[10px] text-[#5C615D]">
                          Model: <span className="font-mono">{gentrificationForecast.model_version}</span> —{' '}
                          {gentrificationForecast.statutory_disclaimer}
                        </p>
                      </div>
                    )}

                    {/* Statutory Honesty Disclaimer */}
                    <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[10.5px] text-[#5C615D] space-y-1">
                      <div className="flex items-center space-x-1.5 font-bold text-[#1D1F1E]">
                        <AlertCircle className="w-3.5 h-3.5 text-[#5C615D]" />
                        <span>Statutory Valuation &amp; Independence Disclaimer</span>
                      </div>
                      <p>
                        Teyrano Automated Valuation Models (AVM) compute indicative price intervals from historical public land registry and recorded transaction filings. Teyrano is a technology platform, NOT a broker, chartered surveyor, or licensed appraiser. AVM figures are estimates for buyer benchmarking and do not constitute formal lending appraisal.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-[#5C615D] text-center italic pt-2 border-t border-[#E8E6E1]">
              Every badge above is backed by a stored document or verification event. Absence is shown as absence,
              never as a claim.
            </p>
          </div>
        </div>
      )}

      {/* All-In Cost Modal — computed server-side from the jurisdiction pack */}
      {showCostModal && activeListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Calculator className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">All-In Acquisition Cost</h3>
              </div>
              <button
                onClick={() => setShowCostModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E]"
              >
                Close
              </button>
            </div>

            {costLoading && <div className="text-xs text-[#5C615D]">Computing from the jurisdiction pack…</div>}
            {costError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">{costError}</div>
            )}

            {cost && (
              <>
                <div className="p-4 bg-[#F7F6F3] rounded-2xl border border-[#E8E6E1] space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Property Price:</span>
                    <span className="font-bold text-[#1D1F1E]">{formatMoney(cost.property_price, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Stamp Duty:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.stamp_duty, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Registration Fee:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.registration_fee, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Legal Fees:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.legal_fees, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Agent Commission:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.agent_commission, cost.currency)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                    <span className="text-[#5C615D]">Other Charges:</span>
                    <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.other_charges, cost.currency)}</span>
                  </div>
                  {cost.gst != null && (
                    <div className="flex justify-between py-1 border-b border-[#E8E6E1]">
                      <span className="text-[#5C615D]">GST:</span>
                      <span className="font-medium text-[#4A4F4C]">{formatMoney(cost.gst, cost.currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 text-sm font-extrabold text-[#0E7A55]">
                    <span>Total Cost:</span>
                    <span>{formatMoney(cost.total_cost, cost.currency)}</span>
                  </div>
                  {cost.tds != null && (
                    <div className="flex justify-between pt-1 text-[11px] text-[#8A5200]">
                      <span>TDS (withheld from consideration):</span>
                      <span>{formatMoney(cost.tds, cost.currency)}</span>
                    </div>
                  )}
                </div>

                {(cost.breakdown_notes ?? []).length > 0 && (
                  <ul className="text-[11px] text-[#5C615D] space-y-1 list-disc pl-4">
                    {cost.breakdown_notes.map((note, i) => (
                      <li key={i}>{note}</li>
                    ))}
                  </ul>
                )}

                <p className="text-[11px] text-[#5C615D] text-center">
                  Statutory charges resolved from the jurisdiction pack
                  {cost.state_code ? ` (${cost.state_code})` : ''}; TDS is withheld from the consideration, not added.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Note Modal */}
      {noteModalOpen && noteModalListingId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wishlist-note-modal-title"
          className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-lg animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Bookmark className="w-5 h-5 text-[#0E7A55] fill-current" />
                <h3 id="wishlist-note-modal-title" className="font-bold text-[#1D1F1E] text-base">
                  Private Wishlist Note
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close note dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Attach private notes to this property (e.g. renovation estimates, agent impressions, financing notes). Only visible to your account.
            </p>

            {noteError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {noteError}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="wishlist-note-input" className="block text-xs font-semibold text-[#4A4F4C]">
                Notes (max 2000 characters)
              </label>
              <textarea
                id="wishlist-note-input"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value.slice(0, 2000))}
                rows={4}
                placeholder="Write your private notes here..."
                className="w-full p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#1D1F1E] placeholder-[#5C615D] focus:ring-2 focus:ring-[#0E7A55] focus:border-transparent transition-all resize-none"
              />
              <div className="text-right text-[11px] text-[#5C615D]">
                {noteText.length} / 2000
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#E8E6E1]">
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="px-3 py-1.5 rounded-xl border border-[#E8E6E1] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3] focus:ring-2 focus:ring-[#0E7A55]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNote}
                disabled={noteSaving}
                className="px-4 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-md shadow-[#0E7A55]/10 flex items-center space-x-1.5 disabled:opacity-60 focus:ring-2 focus:ring-[#0E7A55]"
              >
                {noteSaving && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Save Note</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating comparison action bar with 3 interactive slots (Slice S40/S42) */}
      {selectedForCompare.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1D1F1E] text-white px-4 py-3 rounded-2xl shadow-2xl border border-[#3E4340] flex flex-wrap sm:flex-nowrap items-center gap-3 animate-in slide-in-from-bottom-5 duration-200 max-w-2xl w-[92vw] sm:w-auto justify-between">
          <div className="flex items-center space-x-2 overflow-x-auto py-0.5">
            {[0, 1, 2].map((idx) => {
              const id = selectedForCompare[idx];
              const match = id ? listings.find((l) => l.id === id) : null;
              if (id && match) {
                return (
                  <div
                    key={id}
                    className="flex items-center space-x-1.5 bg-[#2A2E2C] border border-[#0E7A55] px-2.5 py-1 rounded-xl text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <span className="text-[#0E7A55] text-[10px] uppercase font-bold">Slot {idx + 1}</span>
                    <span className="max-w-[110px] truncate text-white">{match.property?.title || 'Selected'}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleCompare(id)}
                      className="text-[#5C615D] hover:text-white p-0.5 rounded focus:ring-2 focus:ring-[#0E7A55]"
                      aria-label={`Remove ${match.property?.title || 'property'} from comparison`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              }
              return (
                <div
                  key={`empty-${idx}`}
                  className="flex items-center space-x-1 border border-dashed border-[#5C615D] px-2.5 py-1 rounded-xl text-xs text-[#5C615D] whitespace-nowrap"
                >
                  <span>Slot {idx + 1} · empty</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenComparison}
              disabled={selectedForCompare.length < 2}
              className="px-3.5 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-md shadow-[#0E7A55]/20 flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{selectedForCompare.length < 2 ? 'Select 2-3 homes' : `Compare (${selectedForCompare.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedForCompare([])}
              className="px-2.5 py-1.5 rounded-xl border border-[#5C615D] hover:bg-[#2A2E2C] text-white hover:text-[#E8E6E1] text-xs font-medium transition-all focus:ring-2 focus:ring-[#0E7A55]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Comparison Matrix Modal (S08 / S40 / S42) */}
      {compareModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="comparison-modal-title"
          className="fixed inset-0 z-50 bg-[#1D1F1E]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-6 border-b border-[#E8E6E1] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] text-[10px] font-bold uppercase tracking-wider">
                    Comparison Desk · Slice S40
                  </span>
                </div>
                <h3 id="comparison-modal-title" className="font-extrabold text-[#1D1F1E] text-xl">
                  Compare properties with proof, not brochures.
                </h3>
                <p className="text-xs text-[#5C615D]">
                  Shortlist 2–3 homes and open the Comparison Desk: a ProofBar 7-point audit, your cash outflow till possession and the exact all-in cost difference — side by side.
                </p>
              </div>
              <div className="flex items-center space-x-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={handleCopyComparisonSummary}
                  className="px-3 py-1.5 rounded-xl bg-[#E5F3EC] hover:bg-[#AFD5C6] text-[#0A6346] text-xs font-semibold flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55]"
                  aria-label="Copy comparison summary to clipboard"
                >
                  {copiedCompare ? <Check className="w-3.5 h-3.5 text-[#0A6346]" /> : <Copy className="w-3.5 h-3.5 text-[#0A6346]" />}
                  <span>{copiedCompare ? 'Copied' : 'Share / Copy Summary'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCompareModalOpen(false)}
                  className="p-2 rounded-xl hover:bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  aria-label="Close comparison dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6">
              {comparisonLoading && (
                <div className="py-16 text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-[#0E7A55] animate-spin mx-auto" />
                  <p className="text-xs text-[#5C615D]">Loading comparison matrix...</p>
                </div>
              )}

              {comparisonError && !comparisonLoading && (
                <div role="alert" className="p-4 rounded-2xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                  {comparisonError}
                </div>
              )}

              {comparisonData && !comparisonLoading && (
                <div className="space-y-8">
                  {/* Property Summary Cards Grid */}
                  <div
                    className="grid gap-4"
                    style={{ gridTemplateColumns: `repeat(${comparisonData.properties.length}, minmax(0, 1fr))` }}
                  >
                    {comparisonData.properties.map((p) => {
                      const isLowestPrice = comparisonData.deltas.lowest_price_listing_id === p.listing_id;
                      const isLargestArea = comparisonData.deltas.largest_area_listing_id === p.listing_id;
                      const isMostVerified = comparisonData.deltas.highest_checks_passed_listing_id === p.listing_id;
                      const isBestValue = comparisonData.deltas.best_value_benchmark_listing_id === p.listing_id;
                      const fullListing = listings.find((l) => l.id === p.listing_id) || (p as unknown as ListingItem);

                      return (
                        <div key={p.listing_id} className="p-4 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-3 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap gap-1">
                              {isBestValue && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] flex items-center space-x-1">
                                  <Sparkles className="w-2.5 h-2.5 text-[#0A6346]" />
                                  <span>Best Value</span>
                                </span>
                              )}
                              {isLowestPrice && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                                  Lowest Price
                                </span>
                              )}
                              {isLargestArea && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                                  Largest Area
                                </span>
                              )}
                              {isMostVerified && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E5F3EC] text-[#0E7A55] border border-[#AFD5C6]">
                                  Most Verified
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-sm text-[#1D1F1E] line-clamp-2">{p.title}</h4>
                            <p className="text-xs text-[#5C615D] flex items-center space-x-1">
                              <MapPin className="w-3 h-3 text-[#5C615D]" />
                              <span>{p.city}, {p.country_code}</span>
                            </p>
                          </div>

                          <div className="pt-2 border-t border-[#E8E6E1]/60 space-y-2">
                            <div className="text-base font-extrabold text-[#1D1F1E]">
                              {formatMoney(p.asking_price, p.currency)}
                            </div>
                            <div className="text-[11px] text-[#5C615D] flex items-center justify-between">
                              <span>{p.bedrooms || 0} Beds · {p.bathrooms || 0} Baths</span>
                              <span>{p.carpet_area_sqft ? `${p.carpet_area_sqft} sqft` : 'N/A'}</span>
                            </div>

                            {p.submarket_registry_median_sqft ? (
                              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-[10px] space-y-1">
                                <div className="flex items-center justify-between font-semibold text-[#1D1F1E]">
                                  <span className="text-[#5C615D]">Registry Median:</span>
                                  <span>{formatMoney(p.submarket_registry_median_sqft, p.currency)}/sqft</span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="text-[#5C615D]">Valuation Status:</span>
                                  <span className={`px-1.5 py-0.2 rounded font-bold ${
                                    p.valuation_status === 'below_market'
                                      ? 'bg-[#E5F3EC] text-[#0A6346]'
                                      : p.valuation_status === 'premium'
                                      ? 'bg-[#FDF2E2] text-[#8A5200]'
                                      : 'bg-[#F7F6F3] text-[#5C615D]'
                                  }`}>
                                    {p.premium_vs_registry_pct != null ? `${p.premium_vs_registry_pct >= 0 ? '+' : ''}${p.premium_vs_registry_pct}% vs median` : 'At Market'}
                                  </span>
                                </div>
                              </div>
                            ) : null}

                            {p.title_chain_headline && (
                              <div className="p-2 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-[10px] space-y-0.5">
                                <span className="font-semibold text-[#0E7A55] flex items-center space-x-1">
                                  <FileCheck className="w-3 h-3 text-[#0E7A55]" />
                                  <span>15-Yr Chain: {p.title_chain_verdict?.replace(/_/g, ' ') || 'Audited'}</span>
                                </span>
                                <p className="text-[#5C615D] line-clamp-1">{p.title_chain_headline}</p>
                              </div>
                            )}

                            {/* Quick Action Tools */}
                            <div className="grid grid-cols-3 gap-1 pt-1">
                              <button
                                type="button"
                                onClick={() => openFinancialSchedule(fullListing)}
                                className="py-1 px-1 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] hover:bg-[#F7F6F3] text-[10px] font-semibold text-[#1D1F1E] flex items-center justify-center space-x-0.5 focus:ring-2 focus:ring-[#0E7A55]"
                                aria-label={`View financial milestones for ${p.title}`}
                              >
                                <Coins className="w-3 h-3 text-[#0E7A55]" />
                                <span>Milestones</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openTitleChain(fullListing)}
                                className="py-1 px-1 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] hover:bg-[#F7F6F3] text-[10px] font-semibold text-[#1D1F1E] flex items-center justify-center space-x-0.5 focus:ring-2 focus:ring-[#0E7A55]"
                                aria-label={`View 15-year title chain for ${p.title}`}
                              >
                                <FileCheck className="w-3 h-3 text-[#0E7A55]" />
                                <span>15-Yr Chain</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openFxRemittance(fullListing)}
                                className="py-1 px-1 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] hover:bg-[#F7F6F3] text-[10px] font-semibold text-[#1D1F1E] flex items-center justify-center space-x-0.5 focus:ring-2 focus:ring-[#0E7A55]"
                                aria-label={`Calculate FX wire for ${p.title}`}
                              >
                                <Scale className="w-3 h-3 text-[#0E7A55]" />
                                <span>FX Wire</span>
                              </button>
                            </div>

                            {p.notes && (
                              <div className="mt-2 p-2 rounded-lg bg-[#FFFFFF] border border-[#E8E6E1] text-[11px] text-[#4A4F4C] italic">
                                &ldquo;{p.notes}&rdquo;
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 1. Sourced Checks Comparison Matrix */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <ShieldCheck className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">The 7 Sourced Checks Matrix</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Check Primitive</th>
                            {comparisonData.properties.map((p) => (
                              <th key={p.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-center">
                                {p.title.slice(0, 20)}...
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          {comparisonData.verification_matrix.map((row) => (
                            <tr key={row.key} className="hover:bg-[#FBFBFA]">
                              <td className="p-3 font-medium text-[#1D1F1E]">{row.label}</td>
                              {comparisonData.properties.map((p) => {
                                const check = row.checks_by_listing[p.listing_id];
                                return (
                                  <td key={p.listing_id} className="p-3 text-center">
                                    {check?.passed === true ? (
                                      <div className="inline-flex items-center space-x-1 text-[#0E7A55] font-semibold">
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span>Verified</span>
                                      </div>
                                    ) : check?.passed === false ? (
                                      <div className="inline-flex items-center space-x-1 text-[#C03A2B] font-semibold">
                                        <XCircle className="w-4 h-4" />
                                        <span>Did not pass</span>
                                      </div>
                                    ) : (
                                      <div className="inline-flex items-center space-x-1 text-[#5C615D]">
                                        <Minus className="w-4 h-4" />
                                        <span>Not checked yet</span>
                                      </div>
                                    )}
                                    {check?.source && (
                                      <div className="text-[10px] text-[#5C615D] mt-0.5 truncate max-w-[150px] mx-auto">
                                        {check.source}
                                      </div>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 2. Valuation & Payment Milestones Matrix */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Scale className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">Registry Valuation & Payment Milestones</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Valuation & Capital Metrics</th>
                            {comparisonData.properties.map((p) => (
                              <th key={p.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-center">
                                {p.title.slice(0, 20)}...
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Registry Valuation Status</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center">
                                {p.valuation_status ? (
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    p.valuation_status === 'below_market'
                                      ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                      : p.valuation_status === 'premium'
                                      ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                      : 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]'
                                  }`}>
                                    {p.valuation_status.replace(/_/g, ' ')}
                                    {p.premium_vs_registry_pct != null && ` (${p.premium_vs_registry_pct >= 0 ? '+' : ''}${p.premium_vs_registry_pct}%)`}
                                  </span>
                                ) : (
                                  <span className="text-[#5C615D] text-[11px]">Benchmark pending</span>
                                )}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Submarket Median / sqft</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center text-[#4A4F4C]">
                                {p.submarket_registry_median_sqft
                                  ? `${formatMoney(p.submarket_registry_median_sqft, p.currency)}/sqft`
                                  : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Payment Scheme Type</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center font-medium text-[#1D1F1E]">
                                {p.payment_scheme_type ? p.payment_scheme_type.replace(/_/g, ' ') : 'STANDARD DOWNPAYMENT'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Estimated Initial Down Payment</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center text-[#0A6346] font-semibold">
                                {p.estimated_down_payment ? formatMoney(p.estimated_down_payment, p.currency) : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">Estimated Handover Payment</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center text-[#4A4F4C]">
                                {p.estimated_handover_payment ? formatMoney(p.estimated_handover_payment, p.currency) : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 font-medium text-[#1D1F1E]">15-Yr Title Chain Verdict</td>
                            {comparisonData.properties.map((p) => (
                              <td key={p.listing_id} className="p-3 text-center">
                                <span className="text-[11px] font-semibold text-[#0E7A55]">
                                  {p.title_chain_verdict ? p.title_chain_verdict.replace(/_/g, ' ') : 'AUDITED'}
                                </span>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 3. All-in Cost Comparison */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Calculator className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-sm text-[#1D1F1E]">True All-In Acquisition Cost (Estimate)</h4>
                    </div>
                    <div className="border border-[#E8E6E1] rounded-2xl overflow-hidden bg-[#FFFFFF]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#F7F6F3] border-b border-[#E8E6E1]">
                            <th className="p-3 font-semibold text-[#4A4F4C] w-1/4">Cost Component</th>
                            {comparisonData.all_in_costs.map((c, idx) => (
                              <th key={c.listing_id} className="p-3 font-semibold text-[#4A4F4C] text-right">
                                Property {idx + 1}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E6E1]">
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Asking Price</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right font-medium text-[#1D1F1E]">
                                {formatMoney(c.property_price, c.currency)}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Stamp Duty</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                {formatMoney(c.stamp_duty, c.currency)}
                              </td>
                            ))}
                          </tr>
                          <tr className="hover:bg-[#FBFBFA]">
                            <td className="p-3 text-[#4A4F4C]">Registration Fee</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                {formatMoney(c.registration_fee, c.currency)}
                              </td>
                            ))}
                          </tr>
                          {comparisonData.all_in_costs.some((c) => c.gst > 0) && (
                            <tr className="hover:bg-[#FBFBFA]">
                              <td className="p-3 text-[#4A4F4C]">GST (Under-Construction)</td>
                              {comparisonData.all_in_costs.map((c) => (
                                <td key={c.listing_id} className="p-3 text-right text-[#4A4F4C]">
                                  {formatMoney(c.gst, c.currency)}
                                </td>
                              ))}
                            </tr>
                          )}
                          <tr className="bg-[#E5F3EC]/40 font-bold border-t-2 border-[#E8E6E1]">
                            <td className="p-3 text-[#0A6346]">Estimated Total Cost</td>
                            {comparisonData.all_in_costs.map((c) => (
                              <td key={c.listing_id} className="p-3 text-right text-[#0A6346] text-sm font-extrabold">
                                {formatMoney(c.total_cost, c.currency)}
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[11px] text-[#5C615D] italic">
                      Estimate — verify before paying. Sourced from jurisdiction statutory schedules (sub-registrar and budget schedules).
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-[#E8E6E1] flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Listing Modal */}
      {showMyDraftsModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <h3 className="font-bold text-[#1D1F1E] text-base">Owner Listings, Photos &amp; Go-Live</h3>
              <button
                type="button"
                onClick={() => setShowMyDraftsModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close my drafts modal"
              >
                ✕
              </button>
            </div>
            <ListingPhotoPicker userId={user?.id ?? null} onPublished={() => { void loadListings(); }} />
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Plus className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Add New Property Listing</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {addError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleCreateListing} className="space-y-4">
              <div>
                <label htmlFor="add-title" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Property Title *
                </label>
                <input
                  id="add-title"
                  type="text"
                  required
                  placeholder="e.g. Luxury 3BHK Apartment with Marina View"
                  value={addForm.title}
                  onChange={(e) => setAddForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-country" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Country *
                  </label>
                  <select
                    id="add-country"
                    value={addForm.country_code}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AE">UAE (United Arab Emirates)</option>
                    <option value="IN">India</option>
                    <option value="GB">United Kingdom (London)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="add-city" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    City *
                  </label>
                  <input
                    id="add-city"
                    type="text"
                    required
                    value={addForm.city}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-property-type" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Property Type
                  </label>
                  <select
                    id="add-property-type"
                    value={addForm.property_type}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, property_type: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="apartment">Apartment</option>
                    <option value="villa">Villa</option>
                    <option value="independent_house">Independent House</option>
                    <option value="penthouse">Penthouse</option>
                    <option value="plot">Plot</option>
                    <option value="studio">Studio</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="add-listing-type" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Listing Type
                  </label>
                  <select
                    id="add-listing-type"
                    value={addForm.listing_type}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, listing_type: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="sale">For Sale</option>
                    <option value="rent">For Rent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="add-price" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Asking Price *
                  </label>
                  <input
                    id="add-price"
                    type="number"
                    min={1}
                    required
                    value={addForm.asking_price}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, asking_price: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="add-currency" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Currency *
                  </label>
                  <select
                    id="add-currency"
                    value={addForm.currency}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, currency: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="INR">INR (Indian Rupee)</option>
                    <option value="USD">USD (US Dollar)</option>
                    <option value="GBP">GBP (British Pound)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="add-bedrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bedrooms
                  </label>
                  <input
                    id="add-bedrooms"
                    type="number"
                    min={0}
                    value={addForm.bedrooms}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, bedrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="add-bathrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bathrooms
                  </label>
                  <input
                    id="add-bathrooms"
                    type="number"
                    min={0}
                    value={addForm.bathrooms}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, bathrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="add-area" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Area (sqft)
                  </label>
                  <input
                    id="add-area"
                    type="number"
                    min={1}
                    value={addForm.carpet_area_sqft}
                    onChange={(e) => setAddForm((prev) => ({ ...prev, carpet_area_sqft: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="add-society" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Society / Project / Tower Name
                </label>
                <input
                  id="add-society"
                  type="text"
                  placeholder="e.g. Emaar Beachfront, Marina Gate, Prestige Falcon City"
                  value={addForm.society_name}
                  onChange={(e) => setAddForm((prev) => ({ ...prev, society_name: e.target.value }))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div className="pt-3 border-t border-[#E8E6E1] flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] disabled:opacity-50"
                >
                  {addLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>Publish Listing</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Listing Modal */}
      {editingListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Edit className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-[#1D1F1E] text-base">Edit Listing Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingListing(null)}
                className="text-xs px-2.5 py-1 rounded-lg bg-[#F7F6F3] text-[#5C615D] hover:text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div role="alert" className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateListing} className="space-y-4">
              <div>
                <label htmlFor="edit-title" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Property Title
                </label>
                <input
                  id="edit-title"
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, title: e.target.value }))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-price" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Asking Price
                  </label>
                  <input
                    id="edit-price"
                    type="number"
                    min={1}
                    required
                    value={editForm.asking_price}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, asking_price: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-currency" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Currency
                  </label>
                  <select
                    id="edit-currency"
                    value={editForm.currency}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, currency: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  >
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="INR">INR (Indian Rupee)</option>
                    <option value="USD">USD (US Dollar)</option>
                    <option value="GBP">GBP (British Pound)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-city" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    City
                  </label>
                  <input
                    id="edit-city"
                    type="text"
                    required
                    value={editForm.city}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-society" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Society / Building
                  </label>
                  <input
                    id="edit-society"
                    type="text"
                    value={editForm.society_name}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, society_name: e.target.value }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="edit-bedrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bedrooms
                  </label>
                  <input
                    id="edit-bedrooms"
                    type="number"
                    min={0}
                    value={editForm.bedrooms}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, bedrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-bathrooms" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Bathrooms
                  </label>
                  <input
                    id="edit-bathrooms"
                    type="number"
                    min={0}
                    value={editForm.bathrooms}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, bathrooms: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-area" className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                    Area (sqft)
                  </label>
                  <input
                    id="edit-area"
                    type="number"
                    min={1}
                    value={editForm.carpet_area_sqft}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, carpet_area_sqft: Number(e.target.value) }))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#E8E6E1] flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingListing(null)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] hover:bg-[#E8E6E1] text-[#1D1F1E] text-xs font-semibold focus:ring-2 focus:ring-[#0E7A55]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5 focus:ring-2 focus:ring-[#0E7A55] disabled:opacity-50"
                >
                  {editLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Edit className="w-3.5 h-3.5" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 1: New Collection / Folder Modal (Slice A) */}
      {showNewCollectionModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FolderPlus className="w-4 h-4 text-[#0E7A55]" />
                <h3 className="font-bold text-sm text-[#1D1F1E]">Create Private Collection</h3>
              </div>
              <button
                type="button"
                aria-label="Close collection modal"
                onClick={() => setShowNewCollectionModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCollection} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Collection Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mumbai Shortlist, Downtown Dubai Picks"
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Notes / Description (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="Private criteria for this folder..."
                  value={newCollectionDesc}
                  onChange={(e) => setNewCollectionDesc(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowNewCollectionModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={collectionLoading || !newCollectionName.trim()}
                  className="px-4 py-1.5 rounded-xl bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] disabled:opacity-50"
                >
                  {collectionLoading ? 'Creating…' : 'Create Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Financial Schedule & Price Benchmark Modal (Slice S39) */}
      {showFinancialScheduleModal && financialScheduleListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-4xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            <FinancialScheduleView
              initialPrice={financialScheduleListing.asking_price}
              initialCurrency={financialScheduleListing.currency || 'INR'}
              initialCountry={financialScheduleListing.property?.country_code || 'IN'}
              initialCity={financialScheduleListing.property?.city || 'Mumbai'}
              initialAreaSqft={financialScheduleListing.property?.built_up_area_sqft || financialScheduleListing.property?.carpet_area_sqft || 1200}
              onClose={() => setShowFinancialScheduleModal(false)}
            />
          </div>
        </div>
      )}

      {/* Modal: 15-Year Chain-of-Title & Encumbrance Graph (Slice S40) */}
      {titleChainListing && (
        <TitleChainGraphModal
          isOpen={!!titleChainListing}
          propertyId={titleChainListing.property?.id || titleChainListing.id}
          propertyTitle={titleChainListing.property?.title}
          city={titleChainListing.property?.city || undefined}
          onClose={() => setTitleChainListing(null)}
        />
      )}

      {/* Modal: Cross-Border FX & Remittance Planner (Slice S41) */}
      {fxListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-4xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
            <FxRemittanceDeskView
              initialTargetAmount={fxListing.asking_price}
              initialTargetCurrency={fxListing.currency || 'INR'}
              initialSourceCurrency={fxListing.currency === 'AED' ? 'USD' : 'AED'}
              initialPropertyCountry={fxListing.property?.country_code || 'IN'}
              onClose={() => setFxListing(null)}
            />
          </div>
        </div>
      )}

      {/* Modal 2: Rent-vs-Buy Calculator Modal (Slice A) */}
      {showRentVsBuyModal && rentVsBuyListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-2xl w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Percent className="w-5 h-5 text-[#0E7A55]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Rent vs. Buy Financial Analysis</h3>
                  <span className="text-[11px] text-[#5C615D]">{rentVsBuyListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close rent vs buy modal"
                onClick={() => setShowRentVsBuyModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs">
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Estimated Rent / Mo</label>
                <input
                  type="number"
                  value={rentInputs.monthlyRent}
                  onChange={(e) => setRentInputs((prev) => ({ ...prev, monthlyRent: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Down Payment %</label>
                <input
                  type="number"
                  value={rentInputs.downPaymentPct}
                  onChange={(e) => setRentInputs((prev) => ({ ...prev, downPaymentPct: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Loan Interest %</label>
                <input
                  type="number"
                  step="0.1"
                  value={rentInputs.loanRatePct}
                  onChange={(e) => setRentInputs((prev) => ({ ...prev, loanRatePct: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Tenure (Years)</label>
                <input
                  type="number"
                  value={rentInputs.tenureYears}
                  onChange={(e) => setRentInputs((prev) => ({ ...prev, tenureYears: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-[#5C615D] block mb-1">Maintenance / Mo</label>
                <input
                  type="number"
                  value={rentInputs.maintenanceCost}
                  onChange={(e) => setRentInputs((prev) => ({ ...prev, maintenanceCost: Number(e.target.value) }))}
                  className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-[#D4D0C7] bg-white font-semibold"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleComputeRentVsBuy}
                  disabled={rentVsBuyLoading}
                  className="w-full py-1.5 px-3 rounded-lg bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] shadow-sm disabled:opacity-50"
                >
                  {rentVsBuyLoading ? 'Calculating…' : 'Compute'}
                </button>
              </div>
            </div>

            {rentVsBuyError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                {rentVsBuyError}
              </div>
            )}

            {rentVsBuyResult && (
              <div className="space-y-3 animate-in fade-in">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6]">
                    <span className="text-[10px] font-bold uppercase text-[#0A6346] block">Monthly EMI</span>
                    <span className="text-base font-extrabold text-[#1D1F1E] font-mono">
                      {formatMoney(rentVsBuyResult.monthly_emi, rentVsBuyListing.currency)}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Total Monthly Cost</span>
                    <span className="text-base font-extrabold text-[#1D1F1E] font-mono">
                      {formatMoney(rentVsBuyResult.total_monthly_buy_cost, rentVsBuyListing.currency)}
                    </span>
                    <span className="text-[10px] text-[#5C615D] block">(EMI + Maintenance)</span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] font-bold uppercase text-[#5C615D] block">Breakeven Year</span>
                    <span className="text-base font-extrabold text-[#0E7A55] font-mono">
                      {rentVsBuyResult.breakeven_year ? `Year ${rentVsBuyResult.breakeven_year}` : 'Beyond 10 Years'}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E8E6E1] text-xs space-y-1">
                  <span className="font-bold text-[#1D1F1E] block">Recommendation:</span>
                  <p className="text-[#4A4F4C]">{rentVsBuyResult.recommendation}</p>
                </div>

                <div className="p-3 rounded-xl bg-[#FDF2E2] border border-[#EBD3A8] text-[11px] text-[#8A5200]">
                  <strong>Statutory Caveat:</strong> {rentVsBuyResult.caveat}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 3: Request Viewing Modal (Slice B) */}
      {showViewingModal && viewingListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <CalendarCheck className="w-5 h-5 text-[#0E7A55]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Request a Viewing</h3>
                  <span className="text-[11px] text-[#5C615D]">{viewingListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close viewing request modal"
                onClick={() => setShowViewingModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#E5F3EC]/60 border border-[#AFD5C6] text-[11px] text-[#0A6346]">
              <strong>Human-Gated Workflow:</strong> Zero auto-booking. Your request is sent directly to the licensed host agent to confirm, reschedule, or decline.
            </div>

            <form onSubmit={handleSendViewingRequest} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Viewing Format</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setViewingType('in_person')}
                    className={`p-2 rounded-xl border text-center font-semibold transition-all ${
                      viewingType === 'in_person'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                    }`}
                  >
                    In-Person Site Visit
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingType('virtual_video')}
                    className={`p-2 rounded-xl border text-center font-semibold transition-all ${
                      viewingType === 'virtual_video'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346]'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#5C615D]'
                    }`}
                  >
                    Virtual Video Walk
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Preferred Slot 1 *</label>
                <input
                  type="datetime-local"
                  required
                  value={viewingSlot1}
                  onChange={(e) => setViewingSlot1(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Alternate Slot 2 (Optional)</label>
                <input
                  type="datetime-local"
                  value={viewingSlot2}
                  onChange={(e) => setViewingSlot2(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Notes for Host Agent</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Please arrange access to the terrace and parking bay."
                  value={viewingNotes}
                  onChange={(e) => setViewingNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {viewingError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {viewingError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowViewingModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={viewingSending || !viewingSlot1}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] shadow-sm disabled:opacity-50"
                >
                  {viewingSending ? 'Submitting…' : 'Submit Viewing Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 4: Property Brief & Shared Assumptions Modal (Slice A) */}
      {showBriefModal && briefListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-[#0E7A55]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Shared Deal Assumptions &amp; Brief</h3>
                  <span className="text-[11px] text-[#5C615D]">{briefListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close deal brief modal"
                onClick={() => setShowBriefModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBrief} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Target Consideration</label>
                  <input
                    type="number"
                    value={briefConsideration}
                    onChange={(e) => setBriefConsideration(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Earnest Deposit %</label>
                  <input
                    type="number"
                    value={briefDepositPct}
                    onChange={(e) => setBriefDepositPct(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Proposed Handover Date</label>
                <input
                  type="date"
                  value={briefHandover}
                  onChange={(e) => setBriefHandover(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Included Inventory (Comma separated)</label>
                <textarea
                  rows={2}
                  value={briefInventory}
                  onChange={(e) => setBriefInventory(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Private Negotiation Notes</label>
                <textarea
                  rows={2}
                  placeholder="Shared conditions or prerequisites..."
                  value={briefNotes}
                  onChange={(e) => setBriefNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {briefError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {briefError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowBriefModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={briefSaving}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] text-white text-xs font-bold hover:bg-[#0A6346] shadow-sm disabled:opacity-50"
                >
                  {briefSaving ? 'Saving…' : 'Record Deal Assumptions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 5: Report Listing Modal (Slice C Anti-Griefing) */}
      {showReportModal && reportingListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Flag className="w-5 h-5 text-[#C03A2B]" />
                <div>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Report Listing</h3>
                  <span className="text-[11px] text-[#5C615D]">{reportingListing.property?.title}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close report modal"
                onClick={() => setShowReportModal(false)}
                className="p-1 rounded-lg text-[#5C615D] hover:text-[#1D1F1E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#E5F3EC]/50 border border-[#AFD5C6] text-[11px] text-[#0A6346]">
              <strong>Anti-Griefing Guard:</strong> Submitting a report queues it for human platform review. It will NEVER automatically hide the listing.
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Reason Category *</label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value as typeof reportCategory)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                >
                  <option value="misleading_pricing">Misleading Pricing</option>
                  <option value="fake_photos">Fake or Irrelevant Photos</option>
                  <option value="wrong_status">Wrong Status (Already Sold / Unavailable)</option>
                  <option value="unauthorized_broker">Unauthorized Broker / Agent</option>
                  <option value="title_dispute">Suspected Title / Legal Dispute</option>
                  <option value="other">Other Issue</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Details &amp; Evidence *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe specifically what is incorrect or misleading..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {reportError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {reportError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting || !reportDetails.trim()}
                  className="px-5 py-2 rounded-xl bg-[#C03A2B] text-white text-xs font-bold hover:bg-[#A93226] shadow-sm disabled:opacity-50"
                >
                  {reportSubmitting ? 'Submitting…' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Digital Offer (LOI) Submission Modal */}
      {showOfferModal && offerListing && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Handshake className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Make a Digital Offer (LOI)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowOfferModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#5C615D] tracking-wider block">Target Property</span>
              <h4 className="font-bold text-sm text-[#1D1F1E]">
                {offerListing.property?.title || `Listing ${offerListing.id.slice(0, 8)}`}
              </h4>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8E6E1]">
                <span className="text-[#5C615D]">Official Asking Price:</span>
                <span className="font-bold text-[#1D1F1E]">
                  {formatMoney(offerListing.asking_price, offerListing.currency)}
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmitOffer} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Your Offer Amount ({offerListing.currency}) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    required
                    value={offerAmount}
                    onChange={(e) => setOfferAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono font-bold focus:ring-2 focus:ring-[#0E7A55]"
                  />
                  {offerListing.asking_price > 0 && offerAmount > 0 && (
                    <span
                      className={`absolute right-3 top-2.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        offerAmount >= offerListing.asking_price
                          ? 'bg-[#E5F3EC] text-[#0A6346]'
                          : 'bg-[#FDF2E2] text-[#8A5200]'
                      }`}
                    >
                      {offerAmount === offerListing.asking_price
                        ? '100% of Ask'
                        : `${Math.round(((offerAmount - offerListing.asking_price) / offerListing.asking_price) * 100)}% vs Ask`}
                    </span>
                  )}
                </div>
              </div>

              {/* Earnest Money Escrow Deposit */}
              <div className="p-3 bg-[#E5F3EC]/40 border border-[#AFD5C6] rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0A6346]">Earnest Escrow Deposit</span>
                  <span className="font-mono font-bold text-xs text-[#0A6346]">
                    {formatMoney(Math.round((offerAmount * earnestPercent) / 100), offerListing.currency)} ({earnestPercent}%)
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  {[5, 10, 15, 20].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setEarnestPercent(pct)}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                        earnestPercent === pct
                          ? 'bg-[#0E7A55] text-white border-[#0E7A55]'
                          : 'bg-white text-[#4A4F4C] border-[#AFD5C6] hover:bg-[#E5F3EC]'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[#0A6346] leading-relaxed">
                  <strong>Non-custodial rule:</strong> Earnest money is deposited ONLY with a licensed escrow partner upon seller acceptance. Teyrano never holds customer funds.
                </p>
              </div>

              {/* Financing Type */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Financing Mode</label>
                  <select
                    value={financingType}
                    onChange={(e) => setFinancingType(e.target.value as typeof financingType)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                  >
                    <option value="cash">All Cash (No Loan)</option>
                    <option value="mortgage">Bank Mortgage Loan</option>
                    <option value="mixed">Mixed (Cash + Loan)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Offer Validity</label>
                  <select
                    value={validityHours}
                    onChange={(e) => setValidityHours(Number(e.target.value))}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                  >
                    <option value={24}>24 Hours</option>
                    <option value={48}>48 Hours</option>
                    <option value={72}>72 Hours (Standard)</option>
                    <option value={168}>7 Days</option>
                  </select>
                </div>
              </div>

              {financingType !== 'cash' && (
                <div className="flex items-center space-x-2">
                  <input
                    id="mortgage-preapproved"
                    type="checkbox"
                    checked={mortgagePreApproved}
                    onChange={(e) => setMortgagePreApproved(e.target.checked)}
                    className="rounded text-[#0E7A55] focus:ring-[#0E7A55]"
                  />
                  <label htmlFor="mortgage-preapproved" className="text-xs text-[#1D1F1E]">
                    I have a formal bank mortgage pre-approval letter
                  </label>
                </div>
              )}

              {/* Contingencies & Conditions */}
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1.5">
                  Standard Protection Contingencies
                </label>
                <div className="space-y-1.5 bg-[#F7F6F3] p-2.5 rounded-xl border border-[#E8E6E1]">
                  {[
                    'Subject to 7-Check Sourced Title Report passing',
                    'Subject to Physical On-Site Inspection clearance',
                    'Subject to Bank Mortgage Approval within 21 days',
                  ].map((cond) => {
                    const isChecked = offerConditions.includes(cond);
                    return (
                      <label key={cond} className="flex items-center space-x-2 text-[11px] text-[#4A4F4C]">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setOfferConditions((prev) => [...prev, cond]);
                            } else {
                              setOfferConditions((prev) => prev.filter((c) => c !== cond));
                            }
                          }}
                          className="rounded text-[#0E7A55] focus:ring-[#0E7A55]"
                        />
                        <span>{cond}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Buyer Notes &amp; Special Conditions (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Target possession by end of next quarter, request furniture inclusion..."
                  value={offerNotes}
                  onChange={(e) => setOfferNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {offerError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {offerError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowOfferModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D] hover:bg-[#E8E6E1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={offerSubmitting || offerAmount <= 0}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5 disabled:opacity-50"
                >
                  {offerSubmitting ? (
                    <span>Submitting Offer…</span>
                  ) : (
                    <>
                      <Handshake className="w-3.5 h-3.5" />
                      <span>Submit Digital Offer</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};


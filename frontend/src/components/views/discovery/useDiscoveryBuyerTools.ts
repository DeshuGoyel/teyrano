import React, { useState } from 'react';
import { api } from '../../../services/apiClient';
import { errorMessage } from '../../../lib/errors';
import { RentVsBuyResponse } from '../../../types/api';
import { NavTab } from '../../../context/AppContext';
import { ListingItem } from './discoveryTypes';

interface UseDiscoveryBuyerToolsParams {
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  setActiveTab: (tab: NavTab) => void;
}

/**
 * Manages buyer-side modal state and actions (Rent vs Buy, Financial Schedule,
 * Title Chain, FX Remittance, Property Brief, Viewing Request, Report, Digital Offer).
 */
export function useDiscoveryBuyerTools({ showToast, setActiveTab }: UseDiscoveryBuyerToolsParams) {
  // Rent vs Buy Calculator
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

  // Slice S39: Financial Schedule & Price Benchmark Engine
  const [showFinancialScheduleModal, setShowFinancialScheduleModal] = useState(false);
  const [financialScheduleListing, setFinancialScheduleListing] = useState<ListingItem | null>(null);

  const openFinancialSchedule = (l: ListingItem) => {
    setFinancialScheduleListing(l);
    setShowFinancialScheduleModal(true);
  };

  // Slice S40: 15-Year Chain of Title & Encumbrance Graph
  const [titleChainListing, setTitleChainListing] = useState<ListingItem | null>(null);
  const openTitleChain = (l: ListingItem) => {
    setTitleChainListing(l);
  };

  // Slice S41: Cross-Border FX & Remittance Planner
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
  const [briefInventory, setBriefInventory] = useState(
    'Modular Kitchen, Air Conditioning, Built-in Wardrobes, 1 Reserved Covered Parking',
  );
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
  const [reportCategory, setReportCategory] = useState<
    'misleading_pricing' | 'fake_photos' | 'wrong_status' | 'unauthorized_broker' | 'title_dispute' | 'other'
  >('misleading_pricing');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Digital Offer (LOI) State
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

  return {
    showRentVsBuyModal,
    setShowRentVsBuyModal,
    rentVsBuyListing,
    rentInputs,
    setRentInputs,
    rentVsBuyResult,
    rentVsBuyLoading,
    rentVsBuyError,
    openRentVsBuy,
    handleComputeRentVsBuy,
    showFinancialScheduleModal,
    setShowFinancialScheduleModal,
    financialScheduleListing,
    openFinancialSchedule,
    titleChainListing,
    setTitleChainListing,
    openTitleChain,
    fxListing,
    setFxListing,
    openFxRemittance,
    showBriefModal,
    setShowBriefModal,
    briefListing,
    briefConsideration,
    setBriefConsideration,
    briefDepositPct,
    setBriefDepositPct,
    briefHandover,
    setBriefHandover,
    briefInventory,
    setBriefInventory,
    briefNotes,
    setBriefNotes,
    briefSaving,
    briefError,
    openBriefModal,
    handleSaveBrief,
    showViewingModal,
    setShowViewingModal,
    viewingListing,
    viewingSlot1,
    setViewingSlot1,
    viewingSlot2,
    setViewingSlot2,
    viewingType,
    setViewingType,
    viewingNotes,
    setViewingNotes,
    viewingSending,
    viewingError,
    openViewingModal,
    handleSendViewingRequest,
    showReportModal,
    setShowReportModal,
    reportingListing,
    reportCategory,
    setReportCategory,
    reportDetails,
    setReportDetails,
    reportSubmitting,
    reportError,
    openReportModal,
    handleSubmitReport,
    showOfferModal,
    setShowOfferModal,
    offerListing,
    offerAmount,
    setOfferAmount,
    earnestPercent,
    setEarnestPercent,
    financingType,
    setFinancingType,
    mortgagePreApproved,
    setMortgagePreApproved,
    validityHours,
    setValidityHours,
    offerConditions,
    setOfferConditions,
    offerNotes,
    setOfferNotes,
    offerSubmitting,
    offerError,
    openOfferModal,
    handleSubmitOffer,
  };
}

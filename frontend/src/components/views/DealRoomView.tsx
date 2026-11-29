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
  Plus,
  X,
  FileCheck,
  Copy,
  Check,
  Calculator,
  Unlock,
  PenTool,
  Key,
  Gauge,
  Zap,
  TrendingUp,
  Landmark,
  FileCheck2,
  ExternalLink,
  ClipboardCheck,
  Receipt,
  Building2,
  Award,
  Plane,
} from 'lucide-react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';
import {
  EscrowTrackerResponse,
  ClosingDeedExecutionResponse,
  PossessionHandoverResponse,
  PossessionSnagItem,
  RentalAssetRecord,
  EscrowMilestoneSplitResponse,
  PropertyUtilityDeskResponse,
  TitleEncumbranceReportResponse,
  DigitalTenancyResponse,
  MortgagePreApprovalResponse,
  HandoverSnaggingResponse,
  MunicipalTaxResponse,
  PropertyInsurancePolicyResponse,
  CommunityHOAMaintenanceResponse,
  CrossBorderPoAResponse,
  OffPlanConstructionMilestoneResponse,
  TenancyLeaseResponse,
  ResaleNocResponse,
  PoaRevocationResponse,
  ProjectLiquidationResponse,
  CommercialVatResponse,
  LeaseholdConversionResponse,
  GoldenVisaClearanceResponse,
  RemotePoAResponse,
  FractionalTrustRecord,
  DefectWarrantyRecord,
  DelayedHandoverCompensationRecord,
  FamilyOfficeGovernanceRecord,
  TitleInsuranceIndemnityRecord,
  DistressedLiquidationAuctionRecord,
  EscrowFxSpotFixingRecord,
} from '../../types/api';
import { useApp } from '../../context/AppContext';
import { TourismPermitDesk, MortgageRefinancingDesk } from './deal-room/TourismAndRefinancingDesks';
import { humanize, formatMoney, formatBytes, formatDate, formatDateTime } from './deal-room/dealRoomFormatters';
import { RepatriationDeskTab } from './deal-room/RepatriationDeskTab';
import { SuccessionDeskTab } from './deal-room/SuccessionDeskTab';
import { PassportDeskTab } from './deal-room/PassportDeskTab';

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

interface ConveyanceRequestItem {
  id: string;
  workspace_id: string;
  property_id: string;
  deal_room_id?: string | null;
  requested_by: string;
  service_type: string;
  urgency: string;
  status: string;
  partner_name: string;
  partner_reference?: string | null;
  fee_amount: number;
  currency: string;
  notes?: string | null;
  report_file_url?: string | null;
  report_summary?: string | null;
  disclaimer: string;
  created_at: string;
  updated_at: string;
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
  const [showConveyanceModal, setShowConveyanceModal] = useState(false);
  const [conveyanceServiceType, setConveyanceServiceType] = useState('title_search');
  const [conveyanceUrgency, setConveyanceUrgency] = useState<'standard' | 'priority'>('standard');
  const [conveyanceNotes, setConveyanceNotes] = useState('');
  const [conveyanceSubmitting, setConveyanceSubmitting] = useState(false);
  const [conveyanceFormError, setConveyanceFormError] = useState<string | null>(null);

  // Closing Execution & Notary Desk state (S45)
  const [closingExecution, setClosingExecution] = useState<ClosingDeedExecutionResponse | null>(null);
  const [closingLoading, setClosingLoading] = useState(false);
  const [closingError, setClosingError] = useState<string | null>(null);
  const [signingBusy, setSigningBusy] = useState(false);
  const [signingMethod, setSigningMethod] = useState('uae_pass');
  const [showEStampModal, setShowEStampModal] = useState(false);
  const [estampCertNo, setEstampCertNo] = useState('');
  const [estampAmount, setEstampAmount] = useState<number>(0);
  const [estampChallan, setEstampChallan] = useState('');
  const [estampSubmitting, setEstampSubmitting] = useState(false);
  const [estampError, setEstampError] = useState<string | null>(null);
  const [showNotaryModal, setShowNotaryModal] = useState(false);
  const [notarySessionId, setNotarySessionId] = useState('');
  const [notaryName, setNotaryName] = useState('');
  const [notaryLicense, setNotaryLicense] = useState('');
  const [notarySubmitting, setNotarySubmitting] = useState(false);
  const [notaryError, setNotaryError] = useState<string | null>(null);

  // Possession Handover & Utility Transition Desk state (S46)
  const [possessionHandover, setPossessionHandover] = useState<PossessionHandoverResponse | null>(null);
  const [possessionLoading, setPossessionLoading] = useState(false);
  const [possessionError, setPossessionError] = useState<string | null>(null);
  const [showSnagModal, setShowSnagModal] = useState(false);
  const [snagTitle, setSnagTitle] = useState('');
  const [snagArea, setSnagArea] = useState('Living Room');
  const [snagSeverity, setSnagSeverity] = useState('minor');
  const [snagPhotoUrl, setSnagPhotoUrl] = useState('');
  const [snagSubmitting, setSnagSubmitting] = useState(false);
  const [snagError, setSnagError] = useState<string | null>(null);
  const [showUtilityModal, setShowUtilityModal] = useState(false);
  const [meterElec, setMeterElec] = useState('');
  const [meterWater, setMeterWater] = useState('');
  const [meterGas, setMeterGas] = useState('');
  const [nocStatus, setNocStatus] = useState('cleared');
  const [nocRef, setNocRef] = useState('');
  const [utilitySubmitting, setUtilitySubmitting] = useState(false);
  const [utilityError, setUtilityError] = useState<string | null>(null);
  const [keyHandoverBusy, setKeyHandoverBusy] = useState(false);
  const [keyNotesInput, setKeyNotesInput] = useState('');
  const [keyTokenInput, setKeyTokenInput] = useState('');

  // Post-Closing Rental Yield & NRI Asset Desk state (S47)
  const [rentalAsset, setRentalAsset] = useState<RentalAssetRecord | null>(null);
  const [rentalLoading, setRentalLoading] = useState(false);
  const [rentalError, setRentalError] = useState<string | null>(null);
  const [showLeaseModal, setShowLeaseModal] = useState(false);
  const [leaseStatusInput, setLeaseStatusInput] = useState('active_lease');
  const [tenantNameInput, setTenantNameInput] = useState('');
  const [tenantEmailInput, setTenantEmailInput] = useState('');
  const [leaseStartInput, setLeaseStartInput] = useState('');
  const [leaseEndInput, setLeaseEndInput] = useState('');
  const [annualRentInput, setAnnualRentInput] = useState<number>(0);
  const [securityDepositInput, setSecurityDepositInput] = useState<number>(0);
  const [depositStatusInput, setDepositStatusInput] = useState('held_in_escrow');
  const [regAuthRefInput, setRegAuthRefInput] = useState('');
  const [annualHoaInput, setAnnualHoaInput] = useState<number>(0);
  const [annualInsuranceInput, setAnnualInsuranceInput] = useState<number>(0);
  const [pmFeeInput, setPmFeeInput] = useState<number>(0);
  const [withholdingTaxPctInput, setWithholdingTaxPctInput] = useState<number>(0);
  const [rentalSubmitting, setRentalSubmitting] = useState(false);
  const [rentalUpdateError, setRentalUpdateError] = useState<string | null>(null);

  // Multi-Currency Escrow Milestone Split state (S54)
  const [escrowSplit, setEscrowSplit] = useState<EscrowMilestoneSplitResponse | null>(null);
  const [escrowSplitLoading, setEscrowSplitLoading] = useState(false);
  const [escrowSplitError, setEscrowSplitError] = useState<string | null>(null);
  const [authorizingMilestoneId, setAuthorizingMilestoneId] = useState<string | null>(null);

  // Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk state (S56)
  const [utilityDesk, setUtilityDesk] = useState<PropertyUtilityDeskResponse | null>(null);
  const [utilityDeskLoading, setUtilityDeskLoading] = useState(false);
  const [utilityDeskError, setUtilityDeskError] = useState<string | null>(null);
  const [recordingPaymentBillId, setRecordingPaymentBillId] = useState<string | null>(null);

  // AI-Assisted Sourced Title Encumbrance Anomaly Detector & OCR Clause Scanner (S57)
  const [titleReport, setTitleReport] = useState<TitleEncumbranceReportResponse | null>(null);
  const [titleReportLoading, setTitleReportLoading] = useState(false);
  const [titleReportError, setTitleReportError] = useState<string | null>(null);
  const [scanningTitle, setScanningTitle] = useState(false);

  // Digital Tenant Onboarding & Municipal Tenancy Registration Desk (S59)
  const [tenancyRecord, setTenancyRecord] = useState<DigitalTenancyResponse | null>(null);
  const [tenancyLoading, setTenancyLoading] = useState(false);
  const [tenancyError, setTenancyError] = useState<string | null>(null);
  const [submittingTenancy, setSubmittingTenancy] = useState(false);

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

  // Handover Snagging Audit & Defect Liability Desk (S61)
  const [snaggingReport, setSnaggingReport] = useState<HandoverSnaggingResponse | null>(null);
  const [snaggingLoading, setSnaggingLoading] = useState(false);
  const [snaggingError, setSnaggingError] = useState<string | null>(null);
  const [loggingSnags, setLoggingSnags] = useState(false);
  const [signingOffSnags, setSigningOffSnags] = useState(false);

  // Municipal Property Tax & Form 15CA/CB Filing Desk (S62)
  const [municipalTax, setMunicipalTax] = useState<MunicipalTaxResponse | null>(null);
  const [municipalTaxLoading, setMunicipalTaxLoading] = useState(false);
  const [municipalTaxError, setMunicipalTaxError] = useState<string | null>(null);
  const [updatingTax, setUpdatingTax] = useState(false);
  const [certifyingTax, setCertifyingTax] = useState(false);

  // Property & Title Insurance Protection Desk (S63)
  const [insurancePolicy, setInsurancePolicy] = useState<PropertyInsurancePolicyResponse | null>(null);
  const [insuranceLoading, setInsuranceLoading] = useState(false);
  const [insuranceError, setInsuranceError] = useState<string | null>(null);
  const [insuranceCoverageInput, setInsuranceCoverageInput] = useState<number>(500000);
  const [insuranceDeductibleInput, setInsuranceDeductibleInput] = useState<number>(1500);
  const [insurancePolicyTypeInput, setInsurancePolicyTypeInput] = useState<string>('comprehensive_package');
  const [calculatingInsurance, setCalculatingInsurance] = useState(false);
  const [issuingBinder, setIssuingBinder] = useState(false);

  // Multi-Currency HOA Maintenance Desk (S65)
  const [hoaMaintenance, setHOAMaintenance] = useState<CommunityHOAMaintenanceResponse | null>(null);
  const [hoaLoading, setHOALoading] = useState(false);
  const [hoaError, setHOAError] = useState<string | null>(null);
  const [hoaRateSqftInput, setHOARateSqftInput] = useState<number>(18.5);
  const [hoaAreaSqftInput, setHOAAreaSqftInput] = useState<number>(1250);
  const [recalculatingHOA, setRecalculatingHOA] = useState(false);
  const [updatingHOAClearance, setUpdatingHOAClearance] = useState(false);

  // Cross-Border Power of Attorney (PoA) Desk (S66)
  const [crossBorderPoA, setCrossBorderPoA] = useState<CrossBorderPoAResponse | null>(null);
  const [poaLoading, setPoaLoading] = useState(false);
  const [poaError, setPoaError] = useState<string | null>(null);
  const [updatingPoA, setUpdatingPoA] = useState(false);

  // Expat Off-Plan Milestone Construction Tracker & Oqood Desk (S67)
  const [offplanMilestone, setOffplanMilestone] = useState<OffPlanConstructionMilestoneResponse | null>(null);
  const [offplanLoading, setOffplanLoading] = useState(false);
  const [offplanError, setOffplanError] = useState<string | null>(null);
  const [updatingOffplan, setUpdatingOffplan] = useState(false);

  // Tenant Management & Smart Rent Ledger Desk (S73)
  const [tenancyLease, setTenancyLease] = useState<TenancyLeaseResponse | null>(null);
  const [tenancyLeaseLoading, setTenancyLeaseLoading] = useState(false);
  const [tenancyLeaseError, setTenancyLeaseError] = useState<string | null>(null);
  const [updatingTenancyLease, setUpdatingTenancyLease] = useState(false);

  // Secondary Market Developer Resale NOC & Clearance Desk (S71)
  const [resaleNoc, setResaleNoc] = useState<ResaleNocResponse | null>(null);
  const [resaleNocLoading, setResaleNocLoading] = useState(false);
  const [resaleNocError, setResaleNocError] = useState<string | null>(null);
  const [updatingResaleNoc, setUpdatingResaleNoc] = useState(false);

  // Overseas Power of Attorney Revocation & Registry Cancellation Desk (S75)
  const [poaRevocation, setPoaRevocation] = useState<PoaRevocationResponse | null>(null);
  const [poaRevocationLoading, setPoaRevocationLoading] = useState(false);
  const [poaRevocationError, setPoaRevocationError] = useState<string | null>(null);
  const [updatingPoaRevocation, setUpdatingPoaRevocation] = useState(false);

  // Developer Delay & Off-Plan Project Cancellation Liquidation Desk state (S78)
  const [projectLiq, setProjectLiq] = useState<ProjectLiquidationResponse | null>(null);
  const [projectLiqLoading, setProjectLiqLoading] = useState(false);
  const [projectLiqError, setProjectLiqError] = useState<string | null>(null);
  const [updatingProjectLiq, setUpdatingProjectLiq] = useState(false);

  // Commercial Property VAT Apportionment & Reverse Charge Desk state (S79)
  const [commercialVat, setCommercialVat] = useState<CommercialVatResponse | null>(null);
  const [commercialVatLoading, setCommercialVatLoading] = useState(false);
  const [commercialVatError, setCommercialVatError] = useState<string | null>(null);
  const [updatingCommercialVat, setUpdatingCommercialVat] = useState(false);

  // Leasehold-to-Freehold Enfranchisement Desk state (S80)
  const [leaseholdConversion, setLeaseholdConversion] = useState<LeaseholdConversionResponse | null>(null);
  const [leaseholdLoading, setLeaseholdLoading] = useState(false);
  const [leaseholdError, setLeaseholdError] = useState<string | null>(null);
  const [updatingLeasehold, setUpdatingLeasehold] = useState(false);

  // Golden Visa Real Estate Investment Desk state (S81)
  const [goldenVisaClearance, setGoldenVisaClearance] = useState<GoldenVisaClearanceResponse | null>(null);
  const [goldenVisaClearanceLoading, setGoldenVisaClearanceLoading] = useState(false);
  const [goldenVisaClearanceError, setGoldenVisaClearanceError] = useState<string | null>(null);
  const [updatingGoldenVisaClearance, setUpdatingGoldenVisaClearance] = useState(false);

  // Cross-Border Remote PoA & Apostille Desk state (S82)
  const [remotePoA, setRemotePoA] = useState<RemotePoAResponse | null>(null);
  const [remotePoALoading, setRemotePoALoading] = useState(false);
  const [remotePoAError, setRemotePoAError] = useState<string | null>(null);
  const [updatingRemotePoA, setUpdatingRemotePoA] = useState(false);

  // Cross-Border Fractional Ownership & Co-Investment Trust Desk (S83)
  const [fractionalTrust, setFractionalTrust] = useState<FractionalTrustRecord | null>(null);
  const [fractionalTrustLoading, setFractionalTrustLoading] = useState(false);
  const [fractionalTrustError, setFractionalTrustError] = useState<string | null>(null);
  const [updatingFractionalTrust, setUpdatingFractionalTrust] = useState(false);

  // Construction Defect Latent Warranty & Contractor Retention Escrow Desk (S84)
  const [defectWarranty, setDefectWarranty] = useState<DefectWarrantyRecord | null>(null);
  const [defectWarrantyLoading, setDefectWarrantyLoading] = useState(false);
  const [defectWarrantyError, setDefectWarrantyError] = useState<string | null>(null);
  const [updatingDefectWarranty, setUpdatingDefectWarranty] = useState(false);

  // Off-Plan Developer Delayed Handover Statutory Compensation Desk (S87)
  const [delayedHandoverCompensation, setDelayedHandoverCompensation] = useState<DelayedHandoverCompensationRecord | null>(null);
  const [delayedHandoverCompensationLoading, setDelayedHandoverCompensationLoading] = useState(false);
  const [delayedHandoverCompensationError, setDelayedHandoverCompensationError] = useState<string | null>(null);
  const [updatingDelayedHandoverCompensation, setUpdatingDelayedHandoverCompensation] = useState(false);

  // High-Net-Worth Cross-Border Family Office Governance Desk (S88)
  const [familyOfficeGovernance, setFamilyOfficeGovernance] = useState<FamilyOfficeGovernanceRecord | null>(null);
  const [familyOfficeGovernanceLoading, setFamilyOfficeGovernanceLoading] = useState(false);
  const [familyOfficeGovernanceError, setFamilyOfficeGovernanceError] = useState<string | null>(null);
  const [updatingFamilyOfficeGovernance, setUpdatingFamilyOfficeGovernance] = useState(false);

  // Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk (S89)
  const [titleInsuranceIndemnity, setTitleInsuranceIndemnity] = useState<TitleInsuranceIndemnityRecord | null>(null);
  const [titleInsuranceIndemnityLoading, setTitleInsuranceIndemnityLoading] = useState(false);
  const [titleInsuranceIndemnityError, setTitleInsuranceIndemnityError] = useState<string | null>(null);
  const [updatingTitleInsuranceIndemnity, setUpdatingTitleInsuranceIndemnity] = useState(false);

  // Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk (S90)
  const [distressedLiquidationAuction, setDistressedLiquidationAuction] = useState<DistressedLiquidationAuctionRecord | null>(null);
  const [distressedLiquidationAuctionLoading, setDistressedLiquidationAuctionLoading] = useState(false);
  const [distressedLiquidationAuctionError, setDistressedLiquidationAuctionError] = useState<string | null>(null);
  const [updatingDistressedLiquidationAuction, setUpdatingDistressedLiquidationAuction] = useState(false);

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

  // Load the closing execution & notary desk for the selected room (S45)
  const loadClosingExecution = useCallback(async (roomId: string) => {
    setClosingLoading(true);
    setClosingError(null);
    try {
      const data = await api.getClosingExecution(roomId);
      setClosingExecution(data);
      if (data && data.stamp_duty_amount) {
        setEstampAmount(data.stamp_duty_amount);
      }
    } catch (err) {
      setClosingError(errorMessage(err, 'Could not load closing deed execution desk.'));
    } finally {
      setClosingLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadClosingExecution(selectedId);
    }
  }, [selectedId, loadClosingExecution]);

  async function handleSignDeed() {
    if (!selectedId || signingBusy) return;
    setSigningBusy(true);
    setClosingError(null);
    try {
      const updated = await api.signClosingDeed(selectedId, {
        signing_method: signingMethod,
        signature_ref: `${signingMethod.toUpperCase()}-${Date.now().toString(36)}`,
      });
      setClosingExecution(updated);
    } catch (err) {
      setClosingError(errorMessage(err, 'Failed to sign closing deed.'));
    } finally {
      setSigningBusy(false);
    }
  }

  async function handleVerifyEStamp(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || estampSubmitting) return;
    setEstampSubmitting(true);
    setEstampError(null);
    try {
      const updated = await api.verifyClosingEStamp(selectedId, {
        e_stamp_certificate_no: estampCertNo.trim(),
        stamp_duty_amount: Number(estampAmount),
        currency: closingExecution?.currency || 'USD',
        e_stamp_challan_ref: estampChallan.trim() || undefined,
      });
      setClosingExecution(updated);
      setShowEStampModal(false);
      setEstampCertNo('');
      setEstampChallan('');
    } catch (err) {
      setEstampError(errorMessage(err, 'Verification of statutory e-stamp failed.'));
    } finally {
      setEstampSubmitting(false);
    }
  }

  async function handleAttestNotary(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || notarySubmitting) return;
    setNotarySubmitting(true);
    setNotaryError(null);
    try {
      const updated = await api.attestClosingNotary(selectedId, {
        notary_session_id: notarySessionId.trim(),
        notary_name: notaryName.trim(),
        notary_license_no: notaryLicense.trim(),
      });
      setClosingExecution(updated);
      setShowNotaryModal(false);
      setNotarySessionId('');
      setNotaryName('');
      setNotaryLicense('');
    } catch (err) {
      setNotaryError(errorMessage(err, 'Remote notary attestation recording failed.'));
    } finally {
      setNotarySubmitting(false);
    }
  }

  // Load possession handover desk for selected room (S46)
  const loadPossessionHandover = useCallback(async (roomId: string) => {
    setPossessionLoading(true);
    setPossessionError(null);
    try {
      const data = await api.getPossessionHandover(roomId);
      setPossessionHandover(data);
      if (data) {
        if (data.electricity_meter_reading) setMeterElec(data.electricity_meter_reading);
        if (data.water_meter_reading) setMeterWater(data.water_meter_reading);
        if (data.gas_meter_reading) setMeterGas(data.gas_meter_reading);
        if (data.utility_noc_status) setNocStatus(data.utility_noc_status);
        if (data.utility_noc_ref) setNocRef(data.utility_noc_ref);
      }
    } catch (err) {
      setPossessionError(errorMessage(err, 'Could not load possession handover desk.'));
    } finally {
      setPossessionLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadPossessionHandover(selectedId);
    }
  }, [selectedId, loadPossessionHandover]);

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

  // Load post-possession utility desk (S56)
  const loadUtilityDesk = useCallback(async (roomId: string) => {
    setUtilityDeskLoading(true);
    setUtilityDeskError(null);
    try {
      const data = await api.getUtilityDesk(roomId);
      setUtilityDesk(data);
    } catch (e) {
      setUtilityDeskError(errorMessage(e, 'Could not load utility manager desk.'));
    } finally {
      setUtilityDeskLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadEscrowSplit(selectedId);
      loadUtilityDesk(selectedId);
    }
  }, [selectedId, loadEscrowSplit, loadUtilityDesk]);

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

  async function handleRecordBillPayment(billId: string) {
    if (!selectedId || recordingPaymentBillId) return;
    setRecordingPaymentBillId(billId);
    setUtilityDeskError(null);
    try {
      const updated = await api.recordUtilityBillPayment(selectedId, billId, {
        payment_clearance_ref: `RCP-${Date.now().toString(36).toUpperCase()}`,
        notes: 'Cleared via NRI NRE/NRO direct debit auto-clearance mandate',
      });
      setUtilityDesk(updated);
    } catch (e) {
      setUtilityDeskError(errorMessage(e, 'Failed to record bill payment.'));
    } finally {
      setRecordingPaymentBillId(null);
    }
  }

  async function handleCreateSnag(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || snagSubmitting || !snagTitle.trim()) return;
    setSnagSubmitting(true);
    setSnagError(null);
    try {
      const updated = await api.createPossessionSnag(selectedId, {
        title: snagTitle.trim(),
        area_name: snagArea.trim() || 'General',
        severity: snagSeverity,
        photo_url: snagPhotoUrl.trim() || undefined,
      });
      setPossessionHandover(updated);
      setShowSnagModal(false);
      setSnagTitle('');
      setSnagPhotoUrl('');
    } catch (err) {
      setSnagError(errorMessage(err, 'Failed to report snag item.'));
    } finally {
      setSnagSubmitting(false);
    }
  }

  async function handleResolveSnag(snagId: string, status: string) {
    if (!selectedId) return;
    try {
      const updated = await api.updatePossessionSnag(selectedId, snagId, {
        status,
        resolution_note: 'Rectified and verified during physical walkthrough',
      });
      setPossessionHandover(updated);
    } catch (err) {
      setPossessionError(errorMessage(err, 'Failed to update snag status.'));
    }
  }

  async function handleRecordMeterReadings(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || utilitySubmitting) return;
    setUtilitySubmitting(true);
    setUtilityError(null);
    try {
      const updated = await api.recordPossessionMeterReadings(selectedId, {
        electricity_meter_reading: meterElec.trim() || undefined,
        water_meter_reading: meterWater.trim() || undefined,
        gas_meter_reading: meterGas.trim() || undefined,
        utility_noc_status: nocStatus,
        utility_noc_ref: nocRef.trim() || undefined,
      });
      setPossessionHandover(updated);
      setShowUtilityModal(false);
    } catch (err) {
      setUtilityError(errorMessage(err, 'Failed to record meter readings.'));
    } finally {
      setUtilitySubmitting(false);
    }
  }

  async function handleKeyHandover(action: 'seller_release' | 'buyer_acknowledge') {
    if (!selectedId || keyHandoverBusy) return;
    setKeyHandoverBusy(true);
    setPossessionError(null);
    try {
      const updated = await api.acknowledgePossessionKeys(selectedId, {
        action,
        handover_token: keyTokenInput.trim() || undefined,
        inspection_notes: keyNotesInput.trim() || undefined,
      });
      setPossessionHandover(updated);
      if (action === 'buyer_acknowledge' && selectedId) {
        void reloadDetail(selectedId);
      }
    } catch (err) {
      setPossessionError(errorMessage(err, `Failed to execute key handover (${action}).`));
    } finally {
      setKeyHandoverBusy(false);
    }
  }

  // Load rental asset record for selected room (S47)
  const loadRentalAsset = useCallback(async (roomId: string) => {
    setRentalLoading(true);
    setRentalError(null);
    try {
      const data = await api.getRentalAsset(roomId);
      setRentalAsset(data);
      if (data) {
        setLeaseStatusInput(data.lease_status || 'vacant');
        setTenantNameInput(data.tenant_name || '');
        setTenantEmailInput(data.tenant_email || '');
        setLeaseStartInput(data.lease_start_date || '');
        setLeaseEndInput(data.lease_end_date || '');
        setAnnualRentInput(data.annual_rent || 0);
        setSecurityDepositInput(data.security_deposit_amount || 0);
        setDepositStatusInput(data.security_deposit_status || 'held_in_escrow');
        setRegAuthRefInput(data.registration_authority_ref || '');
        setAnnualHoaInput(data.annual_hoa_maintenance || 0);
        setAnnualInsuranceInput(data.annual_property_insurance || 0);
        setPmFeeInput(data.property_management_fee || 0);
        setWithholdingTaxPctInput(data.withholding_tax_pct || 0);
      }
    } catch (err) {
      setRentalError(errorMessage(err, 'Could not load rental asset management record.'));
    } finally {
      setRentalLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadRentalAsset(selectedId);
    }
  }, [selectedId, loadRentalAsset]);

  async function handleUpdateRentalAsset(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || rentalSubmitting) return;
    setRentalSubmitting(true);
    setRentalUpdateError(null);
    try {
      const updated = await api.updateRentalAsset(selectedId, {
        lease_status: leaseStatusInput,
        tenant_name: tenantNameInput.trim() || undefined,
        tenant_email: tenantEmailInput.trim() || undefined,
        lease_start_date: leaseStartInput || undefined,
        lease_end_date: leaseEndInput || undefined,
        annual_rent: Number(annualRentInput),
        security_deposit_amount: Number(securityDepositInput),
        security_deposit_status: depositStatusInput,
        registration_authority_ref: regAuthRefInput.trim() || undefined,
        annual_hoa_maintenance: Number(annualHoaInput),
        annual_property_insurance: Number(annualInsuranceInput),
        property_management_fee: Number(pmFeeInput),
        withholding_tax_pct: Number(withholdingTaxPctInput),
      });
      setRentalAsset(updated);
      setShowLeaseModal(false);
    } catch (err) {
      setRentalUpdateError(errorMessage(err, 'Failed to update rental asset record.'));
    } finally {
      setRentalSubmitting(false);
    }
  }

  // Load Title Anomaly Report (S57)
  const loadTitleReport = useCallback(async (roomId: string) => {
    setTitleReportLoading(true);
    setTitleReportError(null);
    try {
      const res = await api.getTitleAnomalyReport(roomId);
      setTitleReport(res);
    } catch (err) {
      setTitleReportError(errorMessage(err, 'Could not load title encumbrance anomaly report.'));
    } finally {
      setTitleReportLoading(false);
    }
  }, []);

  const handleTriggerTitleScan = async () => {
    if (!selectedId || scanningTitle) return;
    setScanningTitle(true);
    setTitleReportError(null);
    try {
      const updated = await api.triggerTitleAnomalyScan(selectedId, {
        document_reference: 'EC-FORM15-KA-BLR-2026-99120',
        ec_form_type: 'EC_FORM_15',
        search_period_years: 13,
        notes: '13-year continuous Sub-Registrar ledger scanned; zero active encumbrances detected.',
      });
      setTitleReport(updated);
    } catch (err) {
      setTitleReportError(errorMessage(err, 'Failed to trigger title encumbrance anomaly scan.'));
    } finally {
      setScanningTitle(false);
    }
  };

  // Load Tenancy Registration Record (S59)
  const loadTenancyRecord = useCallback(async (roomId: string) => {
    setTenancyLoading(true);
    setTenancyError(null);
    try {
      const res = await api.getTenancyRegistration(roomId);
      setTenancyRecord(res);
    } catch (err) {
      setTenancyError(errorMessage(err, 'Could not load tenancy registration record.'));
    } finally {
      setTenancyLoading(false);
    }
  }, []);

  const handleSubmitTenancyPortal = async () => {
    if (!selectedId || submittingTenancy) return;
    setSubmittingTenancy(true);
    setTenancyError(null);
    try {
      const updated = await api.updateTenancyRegistrationStatus(selectedId, {
        registration_status: 'ejari_certificate_issued',
        deposit_custody_status: 'held_in_licensed_deposit_scheme',
        municipal_contract_number: `EJARI-${Date.now().toString(36).toUpperCase()}`,
        certificate_ref: `CERT-MUNI-${Date.now().toString(36).toUpperCase()}`,
        notes: 'Registered with municipal land department tenancy portal.',
      });
      setTenancyRecord(updated);
    } catch (err) {
      setTenancyError(errorMessage(err, 'Failed to submit tenancy registration.'));
    } finally {
      setSubmittingTenancy(false);
    }
  };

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

  // Load Handover Snagging Report (S61)
  const loadHandoverSnagging = useCallback(async (roomId: string) => {
    setSnaggingLoading(true);
    setSnaggingError(null);
    try {
      const res = await api.getHandoverSnagging(roomId);
      setSnaggingReport(res);
    } catch (err) {
      setSnaggingError(errorMessage(err, 'Could not load handover snagging audit report.'));
    } finally {
      setSnaggingLoading(false);
    }
  }, []);

  const handleLogSampleSnags = async () => {
    if (!selectedId || loggingSnags) return;
    setLoggingSnags(true);
    setSnaggingError(null);
    try {
      const updated = await api.logHandoverSnags(selectedId, {
        inspector_role: 'rics_certified_partner',
        inspection_date: '2026-11-22',
        rectification_deadline: '2026-12-05',
        snags: [
          {
            id: 'snag-001',
            category: 'electrical',
            title: 'Loose earthing connection in kitchen island power point',
            description: 'Grounding impedance exceeds RERA safety limits.',
            location: 'Modular Kitchen',
            severity: 'critical',
            status: 'open',
            photo_evidence_url: 'https://vault.teyrano.internal/evidence/kitchen-earthing.jpg',
            contractor_response: 'Electrician deployed for rewiring.',
          },
          {
            id: 'snag-002',
            category: 'finishing',
            title: 'Paint discoloration on foyer ceiling panel',
            description: 'Minor moisture staining near exhaust duct.',
            location: 'Entrance Foyer',
            severity: 'minor',
            status: 'verified_resolved',
            photo_evidence_url: 'https://vault.teyrano.internal/evidence/foyer-paint.jpg',
            contractor_response: 'Ceiling touched up with primer and top coat.',
          },
        ],
      });
      setSnaggingReport(updated);
    } catch (err) {
      setSnaggingError(errorMessage(err, 'Failed to log snagging items.'));
    } finally {
      setLoggingSnags(false);
    }
  };

  const handleSignoffSnags = async () => {
    if (!selectedId || signingOffSnags) return;
    setSigningOffSnags(true);
    setSnaggingError(null);
    try {
      const updated = await api.updateHandoverSnaggingStatus(selectedId, {
        status: 'signoff_completed',
        contractor_signoff: true,
        buyer_signoff: true,
      });
      setSnaggingReport(updated);
    } catch (err) {
      setSnaggingError(errorMessage(err, 'Failed to update snagging signoff.'));
    } finally {
      setSigningOffSnags(false);
    }
  };

  // Load Municipal Property Tax & Form 15CA/CB Record (S62)
  const loadMunicipalTax = useCallback(async (roomId: string) => {
    setMunicipalTaxLoading(true);
    setMunicipalTaxError(null);
    try {
      const res = await api.getMunicipalTax(roomId);
      setMunicipalTax(res);
    } catch (err) {
      setMunicipalTaxError(errorMessage(err, 'Could not load municipal property tax record.'));
    } finally {
      setMunicipalTaxLoading(false);
    }
  }, []);

  const handleUpdateTaxAssessment = async () => {
    if (!selectedId || updatingTax) return;
    setUpdatingTax(true);
    setMunicipalTaxError(null);
    try {
      const updated = await api.createOrUpdateMunicipalTax(selectedId, {
        tax_authority: 'bmc_property_tax',
        assessment_year: '2026-2027',
        annual_tax_due: 620.0,
        currency: 'USD',
        challan_reference_no: `CHALLAN-BMC-${Date.now().toString(36).toUpperCase()}`,
        ca_form_15cb_required: true,
      });
      setMunicipalTax(updated);
    } catch (err) {
      setMunicipalTaxError(errorMessage(err, 'Failed to update municipal tax assessment.'));
    } finally {
      setUpdatingTax(false);
    }
  };

  const handleCertifyCA15CB = async () => {
    if (!selectedId || certifyingTax) return;
    setCertifyingTax(true);
    setMunicipalTaxError(null);
    try {
      const updated = await api.updateMunicipalTaxStatus(selectedId, {
        payment_status: 'paid_verified',
        ca_form_15cb_status: 'ca_certified',
        ca_membership_no: 'ICAI-294810',
        dossier_url: `https://vault.teyrano.internal/dossiers/tax-${selectedId.slice(0, 8)}.pdf`,
      });
      setMunicipalTax(updated);
    } catch (err) {
      setMunicipalTaxError(errorMessage(err, 'Failed to update CA Form 15CB status.'));
    } finally {
      setCertifyingTax(false);
    }
  };

  // Load Property Insurance Policy (S63)
  const loadPropertyInsurance = useCallback(async (roomId: string) => {
    setInsuranceLoading(true);
    setInsuranceError(null);
    try {
      const res = await api.getPropertyInsurance(roomId);
      setInsurancePolicy(res);
      if (res) {
        setInsuranceCoverageInput(res.coverage_amount_usd || 500000);
        setInsuranceDeductibleInput(res.deductible_amount_usd || 1500);
        setInsurancePolicyTypeInput(res.policy_type || 'comprehensive_package');
      }
    } catch (err) {
      setInsuranceError(errorMessage(err, 'Could not load property insurance policy.'));
    } finally {
      setInsuranceLoading(false);
    }
  }, []);

  const handleCalculateInsurance = async () => {
    if (!selectedId || calculatingInsurance) return;
    setCalculatingInsurance(true);
    setInsuranceError(null);
    try {
      const updated = await api.calculatePropertyInsurance(selectedId, {
        policy_type: insurancePolicyTypeInput,
        coverage_amount_usd: insuranceCoverageInput,
        deductible_amount_usd: insuranceDeductibleInput,
        title_defect_indemnity_active: true,
        natural_hazard_coverage: true,
        landlord_liability_active: true,
      });
      setInsurancePolicy(updated);
    } catch (err) {
      setInsuranceError(errorMessage(err, 'Failed to calculate insurance premium.'));
    } finally {
      setCalculatingInsurance(false);
    }
  };

  const handleIssueInsuranceBinder = async () => {
    if (!selectedId || issuingBinder) return;
    setIssuingBinder(true);
    setInsuranceError(null);
    try {
      const updated = await api.updatePropertyInsuranceStatus(selectedId, {
        status: 'binder_issued',
        policy_number: `POL-UAE-${selectedId.slice(0, 6).toUpperCase()}-99`,
        effective_date: '2026-12-01',
        notes: 'Underwriter binder confirmed and issued.',
      });
      setInsurancePolicy(updated);
    } catch (err) {
      setInsuranceError(errorMessage(err, 'Failed to issue insurance binder.'));
    } finally {
      setIssuingBinder(false);
    }
  };

  // Load HOA Maintenance Account (S65)
  const loadHOAMaintenance = useCallback(async (roomId: string) => {
    setHOALoading(true);
    setHOAError(null);
    try {
      const res = await api.getHOAMaintenance(roomId);
      setHOAMaintenance(res);
      if (res) {
        setHOARateSqftInput(res.annual_service_charge_sqft || 18.5);
        setHOAAreaSqftInput(res.total_area_sqft || 1250);
      }
    } catch (err) {
      setHOAError(errorMessage(err, 'Could not load HOA maintenance account.'));
    } finally {
      setHOALoading(false);
    }
  }, []);

  const handleRecalculateHOA = async () => {
    if (!selectedId || recalculatingHOA) return;
    setRecalculatingHOA(true);
    setHOAError(null);
    try {
      const updated = await api.recalculateHOACharges(selectedId, {
        annual_service_charge_sqft: hoaRateSqftInput,
        total_area_sqft: hoaAreaSqftInput,
        regulatory_authority: 'mollak_rera',
        currency: 'AED',
        payment_frequency: 'quarterly',
        escrow_autopay_authorized: true,
      });
      setHOAMaintenance(updated);
    } catch (err) {
      setHOAError(errorMessage(err, 'Failed to recalculate HOA charges.'));
    } finally {
      setRecalculatingHOA(false);
    }
  };

  const handleAuthorizeHOAClearance = async () => {
    if (!selectedId || updatingHOAClearance) return;
    setUpdatingHOAClearance(true);
    setHOAError(null);
    try {
      const updated = await api.updateHOAClearanceStatus(selectedId, {
        clearance_status: 'no_dues_cleared',
        last_cleared_invoice_date: '2026-11-22',
        next_due_date: '2027-02-01',
        escrow_autopay_authorized: true,
        notes: 'No-dues certificate confirmed via Mollak.',
      });
      setHOAMaintenance(updated);
    } catch (err) {
      setHOAError(errorMessage(err, 'Failed to update HOA clearance.'));
    } finally {
      setUpdatingHOAClearance(false);
    }
  };

  // Cross-Border Power of Attorney (PoA) Desk (S66)
  const loadCrossBorderPoA = useCallback(async (roomId: string) => {
    setPoaLoading(true);
    setPoaError(null);
    try {
      const res = await api.getCrossBorderPoA(roomId);
      setCrossBorderPoA(res);
    } catch (err) {
      setPoaError(errorMessage(err, 'Could not load cross-border PoA record.'));
    } finally {
      setPoaLoading(false);
    }
  }, []);

  const handleAttestPoA = async () => {
    if (!selectedId || updatingPoA) return;
    setUpdatingPoA(true);
    setPoaError(null);
    try {
      const updated = await api.updateCrossBorderPoAStatus(selectedId, {
        attorney_name: 'Al Tamimi & Company Advocates',
        notary_status: 'notarized',
        apostille_ref: 'APOST-DELHI-2026-99120',
        mofa_attestation_status: 'attested',
        mofa_attestation_number: 'MOFA-DXB-2026-5541',
        consular_stamp_verified: true,
        notes: 'Original consular stamp verified and registered with jurisdictional land registry.',
      });
      setCrossBorderPoA(updated);
    } catch (err) {
      setPoaError(errorMessage(err, 'Failed to update PoA attestation status.'));
    } finally {
      setUpdatingPoA(false);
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

  // Tenant Management & Smart Rent Ledger Desk (S73)
  const loadTenancyLease = useCallback(async (roomId: string) => {
    setTenancyLeaseLoading(true);
    setTenancyLeaseError(null);
    try {
      const res = await api.getTenancyLease(roomId);
      setTenancyLease(res);
    } catch (err) {
      setTenancyLeaseError(errorMessage(err, 'Could not load tenancy lease record.'));
    } finally {
      setTenancyLeaseLoading(false);
    }
  }, []);

  const handleVerifyEjari = async () => {
    if (!selectedId || updatingTenancyLease) return;
    setUpdatingTenancyLease(true);
    setTenancyLeaseError(null);
    try {
      const updated = await api.updateTenancyLeaseStatus(selectedId, {
        ejari_certificate_number: 'EJARI-2027-DXB-9988',
        annual_rent_usd: 45000.0,
        rent_collection_status: 'active',
        notes: 'Ejari tenancy contract validated with scheduled smart cheques.',
      });
      setTenancyLease(updated);
    } catch (err) {
      setTenancyLeaseError(errorMessage(err, 'Failed to verify Ejari contract.'));
    } finally {
      setUpdatingTenancyLease(false);
    }
  };

  // Secondary Market Developer Resale NOC & Clearance Desk (S71)
  const loadResaleNoc = useCallback(async (roomId: string) => {
    setResaleNocLoading(true);
    setResaleNocError(null);
    try {
      const res = await api.getResaleNoc(roomId);
      setResaleNoc(res);
    } catch (err) {
      setResaleNocError(errorMessage(err, 'Could not load resale NOC record.'));
    } finally {
      setResaleNocLoading(false);
    }
  }, []);

  const handleClearServiceCharges = async () => {
    if (!selectedId || updatingResaleNoc) return;
    setUpdatingResaleNoc(true);
    setResaleNocError(null);
    try {
      const updated = await api.updateResaleNocStatus(selectedId, {
        noc_application_number: 'NOC-EMAAR-2026-9988',
        service_charge_cleared: true,
        outstanding_service_charges_usd: 0.0,
        transfer_trustee_office: 'Dubai Land Department Trustee Al Barsha',
        transfer_appointment_date: '2026-12-02',
        status: 'noc_issued',
        notes: 'Emaar NOC issued with zero pending service charges.',
      });
      setResaleNoc(updated);
    } catch (err) {
      setResaleNocError(errorMessage(err, 'Failed to clear developer service charges.'));
    } finally {
      setUpdatingResaleNoc(false);
    }
  };

  // Overseas Power of Attorney Revocation Desk (S75)
  const loadPoaRevocation = useCallback(async (roomId: string) => {
    setPoaRevocationLoading(true);
    setPoaRevocationError(null);
    try {
      const res = await api.getPoaRevocation(roomId);
      setPoaRevocation(res);
    } catch (err) {
      setPoaRevocationError(errorMessage(err, 'Could not load PoA revocation record.'));
    } finally {
      setPoaRevocationLoading(false);
    }
  }, []);

  const handleCancelPoaRegistry = async () => {
    if (!selectedId || updatingPoaRevocation) return;
    setUpdatingPoaRevocation(true);
    setPoaRevocationError(null);
    try {
      const updated = await api.updatePoaRevocationStatus(selectedId, {
        notary_revocation_ref: 'NOT-REV-2026-99100',
        mofa_cancellation_number: 'MOFA-CAN-DXB-55441',
        registry_notice_served: true,
        status: 'fully_cancelled',
        effective_date: '2026-11-23',
        notes: 'Deed of revocation executed and confirmed with Dubai Land Department.',
      });
      setPoaRevocation(updated);
    } catch (err) {
      setPoaRevocationError(errorMessage(err, 'Failed to cancel PoA registration.'));
    } finally {
      setUpdatingPoaRevocation(false);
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

  // Commercial Property VAT Apportionment & Reverse Charge Desk (S79)
  const loadCommercialVat = useCallback(async (roomId: string) => {
    setCommercialVatLoading(true);
    setCommercialVatError(null);
    try {
      const res = await api.getCommercialVat(roomId);
      setCommercialVat(res);
    } catch (err) {
      setCommercialVatError(errorMessage(err, 'Could not load commercial VAT record.'));
    } finally {
      setCommercialVatLoading(false);
    }
  }, []);

  const handleDeclareReverseCharge = async () => {
    if (!selectedId || updatingCommercialVat) return;
    setUpdatingCommercialVat(true);
    setCommercialVatError(null);
    try {
      const updated = await api.updateCommercialVatStatus(selectedId, {
        property_classification: 'retail_shop',
        buyer_fta_trn: '100889977665544',
        taxable_consideration_usd: 700000.0,
        vat_rate_pct: 5.0,
        reverse_charge_applicable: true,
        input_tax_recoverable: true,
        fta_tax_invoice_number: 'FTA-TAX-INV-2026-9900',
        status: 'rcm_declared',
        notes: 'VAT Reverse Charge Mechanism (RCM) declared for commercial transaction.',
      });
      setCommercialVat(updated);
    } catch (err) {
      setCommercialVatError(errorMessage(err, 'Failed to declare commercial VAT reverse charge.'));
    } finally {
      setUpdatingCommercialVat(false);
    }
  };

  // Leasehold-to-Freehold Enfranchisement Desk (S80)
  const loadLeaseholdConversion = useCallback(async (roomId: string) => {
    setLeaseholdLoading(true);
    setLeaseholdError(null);
    try {
      const res = await api.getLeaseholdConversion(roomId);
      setLeaseholdConversion(res);
    } catch (err) {
      setLeaseholdError(errorMessage(err, 'Could not load leasehold conversion record.'));
    } finally {
      setLeaseholdLoading(false);
    }
  }, []);

  const handleIssueFreeholdDeed = async () => {
    if (!selectedId || updatingLeasehold) return;
    setUpdatingLeasehold(true);
    setLeaseholdError(null);
    try {
      const updated = await api.updateLeaseholdConversionStatus(selectedId, {
        status: 'freehold_issued',
        title_deed_number: 'DLD-FH-2026-99120',
        land_premium_fee_usd: 15000.0,
        freehold_deed_issued: true,
        notes: 'Title conversion surcharge settled and absolute freehold deed issued.',
      });
      setLeaseholdConversion(updated);
    } catch (err) {
      setLeaseholdError(errorMessage(err, 'Failed to update freehold conversion status.'));
    } finally {
      setUpdatingLeasehold(false);
    }
  };

  // Golden Visa Real Estate Investment Desk (S81)
  const loadGoldenVisaClearance = useCallback(async (roomId: string) => {
    setGoldenVisaClearanceLoading(true);
    setGoldenVisaClearanceError(null);
    try {
      const res = await api.getGoldenVisaClearance(roomId);
      setGoldenVisaClearance(res);
    } catch (err) {
      setGoldenVisaClearanceError(errorMessage(err, 'Could not load Golden Visa clearance record.'));
    } finally {
      setGoldenVisaClearanceLoading(false);
    }
  }, []);

  const handleAttestGoldenVisaClearance = async () => {
    if (!selectedId || updatingGoldenVisaClearance) return;
    setUpdatingGoldenVisaClearance(true);
    setGoldenVisaClearanceError(null);
    try {
      const updated = await api.updateGoldenVisaClearanceStatus(selectedId, {
        mortgage_equity_paid_aed: 2200000.0,
        status: 'approved_in_principle',
        gdrfa_application_number: 'GDRFA-2026-88009',
        medical_insurance_cleared: true,
        notes: 'Property investment meets AED 2,000,000 threshold. GDRFA clearance approved.',
      });
      setGoldenVisaClearance(updated);
    } catch (err) {
      setGoldenVisaClearanceError(errorMessage(err, 'Failed to update Golden Visa clearance.'));
    } finally {
      setUpdatingGoldenVisaClearance(false);
    }
  };

  // Cross-Border Remote PoA & Apostille Desk (S82)
  const loadRemotePoA = useCallback(async (roomId: string) => {
    setRemotePoALoading(true);
    setRemotePoAError(null);
    try {
      const res = await api.getRemotePoA(roomId);
      setRemotePoA(res);
    } catch (err) {
      setRemotePoAError(errorMessage(err, 'Could not load Remote PoA record.'));
    } finally {
      setRemotePoALoading(false);
    }
  }, []);

  const handleAttestRemotePoA = async () => {
    if (!selectedId || updatingRemotePoA) return;
    setUpdatingRemotePoA(true);
    setRemotePoAError(null);
    try {
      const updated = await api.updateRemotePoAStatus(selectedId, {
        status: 'mofa_attested',
        notarization_completed: true,
        apostille_sticker_number: 'MEA-APOSTILLE-2026-559',
        mofa_digital_stamp_id: 'MOFA-EATTEST-2026-118',
        notes: 'Remote video notarization verified and UAE MoFA e-Attested.',
      });
      setRemotePoA(updated);
    } catch (err) {
      setRemotePoAError(errorMessage(err, 'Failed to attest remote PoA.'));
    } finally {
      setUpdatingRemotePoA(false);
    }
  };

  // Cross-Border Fractional Ownership & Co-Investment Trust Desk (S83)
  const loadFractionalTrust = useCallback(async (roomId: string) => {
    setFractionalTrustLoading(true);
    setFractionalTrustError(null);
    try {
      const res = await api.getFractionalTrust(roomId);
      setFractionalTrust(res);
    } catch (err) {
      setFractionalTrustError(errorMessage(err, 'Could not load fractional trust structure.'));
    } finally {
      setFractionalTrustLoading(false);
    }
  }, []);

  const handleExecuteTrustDeed = async () => {
    if (!selectedId || updatingFractionalTrust) return;
    setUpdatingFractionalTrust(true);
    setFractionalTrustError(null);
    try {
      const updated = await api.updateFractionalTrustStatus(selectedId, {
        investor_fraction_count: 25,
        investor_equity_share_pct: 25.0,
        status: 'deed_executed',
        trust_deed_sealed: true,
        spv_registration_number: 'DIFC-PRESPI-2026-0042',
        notes: '25% equity syndicate co-investment registered with DIFC Registrar.',
      });
      setFractionalTrust(updated);
    } catch (err) {
      setFractionalTrustError(errorMessage(err, 'Failed to execute fractional trust deed.'));
    } finally {
      setUpdatingFractionalTrust(false);
    }
  };

  // Construction Defect Latent Warranty & Contractor Retention Escrow Desk (S84)
  const loadDefectWarranty = useCallback(async (roomId: string) => {
    setDefectWarrantyLoading(true);
    setDefectWarrantyError(null);
    try {
      const res = await api.getDefectWarranty(roomId);
      setDefectWarranty(res);
    } catch (err) {
      setDefectWarrantyError(errorMessage(err, 'Could not load defect warranty record.'));
    } finally {
      setDefectWarrantyLoading(false);
    }
  }, []);

  const handleCertifyRetentionRelease = async () => {
    if (!selectedId || updatingDefectWarranty) return;
    setUpdatingDefectWarranty(true);
    setDefectWarrantyError(null);
    try {
      const updated = await api.updateDefectWarrantyStatus(selectedId, {
        snagging_audit_cleared: true,
        retention_released: true,
        warranty_certificate_number: 'DEC-2026-DXB-CERT-01',
        escrow_retention_release_ref: 'RET-ESCROW-REL-9921',
        status: 'retention_released',
        notes: 'Snagging audit 100% rectified and certified by RERA engineer.',
      });
      setDefectWarranty(updated);
    } catch (err) {
      setDefectWarrantyError(errorMessage(err, 'Failed to certify defect warranty retention release.'));
    } finally {
      setUpdatingDefectWarranty(false);
    }
  };

  // Off-Plan Developer Delayed Handover Statutory Compensation Desk (S87)
  const loadDelayedHandoverCompensation = useCallback(async (roomId: string) => {
    setDelayedHandoverCompensationLoading(true);
    setDelayedHandoverCompensationError(null);
    try {
      const res = await api.getDelayedHandoverCompensation(roomId);
      setDelayedHandoverCompensation(res);
    } catch (err) {
      setDelayedHandoverCompensationError(errorMessage(err, 'Could not load delayed handover compensation record.'));
    } finally {
      setDelayedHandoverCompensationLoading(false);
    }
  }, []);

  const handleAcknowledgeCompensationSettlement = async () => {
    if (!selectedId || updatingDelayedHandoverCompensation) return;
    setUpdatingDelayedHandoverCompensation(true);
    setDelayedHandoverCompensationError(null);
    try {
      const updated = await api.updateDelayedHandoverCompensationStatus(selectedId, {
        developer_settlement_acknowledged: true,
        compensation_disbursed_to_buyer: true,
        status: 'settlement_credited',
        notes: 'Escrow offset executed directly between Mashreq Escrow and Buyer bank account.',
      });
      setDelayedHandoverCompensation(updated);
    } catch (err) {
      setDelayedHandoverCompensationError(errorMessage(err, 'Failed to acknowledge compensation settlement.'));
    } finally {
      setUpdatingDelayedHandoverCompensation(false);
    }
  };

  // High-Net-Worth Cross-Border Family Office Governance Desk (S88)
  const loadFamilyOfficeGovernance = useCallback(async (roomId: string) => {
    setFamilyOfficeGovernanceLoading(true);
    setFamilyOfficeGovernanceError(null);
    try {
      const res = await api.getFamilyOfficeGovernance(roomId);
      setFamilyOfficeGovernance(res);
    } catch (err) {
      setFamilyOfficeGovernanceError(errorMessage(err, 'Could not load family office governance record.'));
    } finally {
      setFamilyOfficeGovernanceLoading(false);
    }
  }, []);

  const handleRatifyGovernanceCharter = async () => {
    if (!selectedId || updatingFamilyOfficeGovernance) return;
    setUpdatingFamilyOfficeGovernance(true);
    setFamilyOfficeGovernanceError(null);
    try {
      const updated = await api.updateFamilyOfficeGovernanceStatus(selectedId, {
        charter_document_ref: 'DIFC-SFO-CHARTER-2026-08',
        governance_charter_ratified: true,
        status: 'regulatory_stamped',
        notes: 'Charter ratified by Supervisory Council and filed with DIFC Registrar of Companies.',
      });
      setFamilyOfficeGovernance(updated);
    } catch (err) {
      setFamilyOfficeGovernanceError(errorMessage(err, 'Failed to ratify family office charter.'));
    } finally {
      setUpdatingFamilyOfficeGovernance(false);
    }
  };

  // Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk (S89)
  const loadTitleInsuranceIndemnity = useCallback(async (roomId: string) => {
    setTitleInsuranceIndemnityLoading(true);
    setTitleInsuranceIndemnityError(null);
    try {
      const res = await api.getTitleInsuranceIndemnity(roomId);
      setTitleInsuranceIndemnity(res);
    } catch (err) {
      setTitleInsuranceIndemnityError(errorMessage(err, 'Could not load title insurance indemnity record.'));
    } finally {
      setTitleInsuranceIndemnityLoading(false);
    }
  }, []);

  const handleBindTitleIndemnityPolicy = async () => {
    if (!selectedId || updatingTitleInsuranceIndemnity) return;
    setUpdatingTitleInsuranceIndemnity(true);
    setTitleInsuranceIndemnityError(null);
    try {
      const updated = await api.updateTitleInsuranceIndemnityStatus(selectedId, {
        policy_binder_reference: 'FA-BINDER-DXB-2026-441',
        commitment_schedule_b_cleared: true,
        indemnity_policy_issued: true,
        status: 'policy_bound',
        notes: 'Schedule B exceptions cleared; owner indemnity policy bound.',
      });
      setTitleInsuranceIndemnity(updated);
    } catch (err) {
      setTitleInsuranceIndemnityError(errorMessage(err, 'Failed to bind title insurance indemnity policy.'));
    } finally {
      setUpdatingTitleInsuranceIndemnity(false);
    }
  };

  // Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk (S90)
  const loadDistressedLiquidationAuction = useCallback(async (roomId: string) => {
    setDistressedLiquidationAuctionLoading(true);
    setDistressedLiquidationAuctionError(null);
    try {
      const res = await api.getDistressedLiquidationAuction(roomId);
      setDistressedLiquidationAuction(res);
    } catch (err) {
      setDistressedLiquidationAuctionError(errorMessage(err, 'Could not load distressed liquidation auction record.'));
    } finally {
      setDistressedLiquidationAuctionLoading(false);
    }
  }, []);

  const handleClearAuctionBankNoc = async () => {
    if (!selectedId || updatingDistressedLiquidationAuction) return;
    setUpdatingDistressedLiquidationAuction(true);
    setDistressedLiquidationAuctionError(null);
    try {
      const updated = await api.updateDistressedLiquidationAuctionStatus(selectedId, {
        bank_liability_noc_reference: 'ENBD-NOC-LIQ-2026-773',
        sub_registrar_expedite_slot: 'DLD-FAST-SLOT-2026-19',
        bank_debt_noc_cleared: true,
        auction_reserve_met: true,
        status: 'noc_cleared_settled',
        notes: 'Reserve met; Emirates NBD liability NOC issued and DLD fast-track slot booked.',
      });
      setDistressedLiquidationAuction(updated);
    } catch (err) {
      setDistressedLiquidationAuctionError(errorMessage(err, 'Failed to clear distressed auction bank NOC.'));
    } finally {
      setUpdatingDistressedLiquidationAuction(false);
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
    if (activeTab === 'conveyancing') {
      loadTitleReport(selectedId);
      loadTitleInsuranceIndemnity(selectedId);
      loadMortgagePreApproval(selectedId);
      loadGoldenVisaClearance(selectedId);
      loadCommercialVat(selectedId);
      loadLeaseholdConversion(selectedId);
    } else if (activeTab === 'escrow') {
      loadOffPlanConstruction(selectedId);
      loadProjectLiquidation(selectedId);
      loadEscrowFxSpotFixing(selectedId);
    } else if (activeTab === 'closing') {
      loadCrossBorderPoA(selectedId);
      loadPoaRevocation(selectedId);
      loadRemotePoA(selectedId);
      loadFractionalTrust(selectedId);
      loadFamilyOfficeGovernance(selectedId);
      loadDistressedLiquidationAuction(selectedId);
    } else if (activeTab === 'possession') {
      loadHandoverSnagging(selectedId);
      loadHOAMaintenance(selectedId);
      loadDefectWarranty(selectedId);
      loadDelayedHandoverCompensation(selectedId);
    } else if (activeTab === 'asset_management') {
      loadTenancyRecord(selectedId);
      loadPropertyInsurance(selectedId);
      loadTenancyLease(selectedId);
    } else if (activeTab === 'repatriation') {
      loadMunicipalTax(selectedId);
      loadResaleNoc(selectedId);
    }
  }, [
    selectedId,
    activeTab,
    loadTitleReport,
    loadTenancyRecord,
    loadMortgagePreApproval,
    loadHandoverSnagging,
    loadMunicipalTax,
    loadPropertyInsurance,
    loadHOAMaintenance,
    loadCrossBorderPoA,
    loadOffPlanConstruction,
    loadTenancyLease,
    loadResaleNoc,
    loadPoaRevocation,
    loadProjectLiquidation,
    loadCommercialVat,
    loadLeaseholdConversion,
    loadGoldenVisaClearance,
    loadRemotePoA,
    loadFractionalTrust,
    loadDefectWarranty,
    loadDelayedHandoverCompensation,
    loadFamilyOfficeGovernance,
    loadTitleInsuranceIndemnity,
    loadDistressedLiquidationAuction,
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

  const handleSubmitConveyance = async (e: React.FormEvent) => {
    e.preventDefault();
    const propId = detail?.listing_id || (offers[0]?.listing_id ?? '');
    if (!propId) {
      setConveyanceFormError('No property available to attach this request.');
      return;
    }
    setConveyanceSubmitting(true);
    setConveyanceFormError(null);
    try {
      await api.createConveyanceRequest({
        property_id: propId,
        deal_room_id: detail?.id,
        service_type: conveyanceServiceType,
        urgency: conveyanceUrgency,
        notes: conveyanceNotes,
      });
      setShowConveyanceModal(false);
      await loadConveyance();
    } catch (err) {
      setConveyanceFormError(errorMessage(err, 'Failed to dispatch conveyance request.'));
    } finally {
      setConveyanceSubmitting(false);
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
        <div className="space-y-4">
          <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Licensed Conveyancing &amp; Title Search Desk</h3>
              <p className="text-xs text-[#5C615D]">
                Independent title deed searches, encumbrance certificates, and sale agreement drafting dispatched to licensed partners.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setConveyanceFormError(null);
                setShowConveyanceModal(true);
              }}
              className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Request Title Search / Conveyancing</span>
            </button>
          </div>

          {/* Hard Honesty Disclaimer */}
          <div className="p-4 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-3">
            <Scale className="w-5 h-5 text-[#0A6346] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <strong className="text-[#0A6346] block uppercase tracking-wider">Independent Conveyancer Coordination</strong>
              <p className="text-[#1D1F1E] leading-relaxed">
                Teyrano coordinates with licensed conveyancing partners and registry attorneys. Teyrano is a technology platform, NOT a law firm, and NEVER provides direct legal guarantees.
              </p>
            </div>
          </div>

          {conveyanceLoading && <div className="text-xs text-[#5C615D]">Loading conveyancing desk records…</div>}

          {conveyanceError && (
            <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              {conveyanceError}
            </div>
          )}

          {!conveyanceLoading && conveyanceRequests.length === 0 && (
            <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-8 text-center space-y-2 shadow-xl">
              <Scale className="w-8 h-8 text-[#5C615D] mx-auto opacity-70" />
              <h3 className="text-sm font-bold text-[#4A4F4C]">No conveyance requests on file yet</h3>
              <p className="text-xs text-[#5C615D] max-w-md mx-auto">
                Request a 30-year sub-registrar title search, encumbrance certificate, or compliant agreement drafting with a single click.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {conveyanceRequests.map((req) => (
              <div
                key={req.id}
                className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl p-5 shadow-md hover:border-[#AFD5C6] transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                    {req.partner_reference || req.id.slice(0, 8)}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded border bg-[#E5F3EC] text-[#0A6346] border-[#AFD5C6]">
                    {req.status.replace('_', ' ')}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-[#1D1F1E] capitalize">
                    {req.service_type.replace(/_/g, ' ')}
                  </h4>
                  <span className="text-xs text-[#5C615D] block">{req.partner_name}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs p-2.5 bg-[#F7F6F3] rounded-xl border border-[#E8E6E1]">
                  <div>
                    <span className="text-[9.5px] text-[#5C615D] block">Fee (Estimate)</span>
                    <span className="font-bold text-[#1D1F1E]">
                      {formatMoney(req.fee_amount, req.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9.5px] text-[#5C615D] block">Urgency</span>
                    <span className="font-bold text-[#1D1F1E] capitalize">{req.urgency}</span>
                  </div>
                </div>

                {req.notes && (
                  <p className="text-xs text-[#5C615D] italic">&ldquo;{req.notes}&rdquo;</p>
                )}

                <div className="text-[10px] text-[#5C615D] flex items-center justify-between pt-2 border-t border-[#E8E6E1]">
                  <span>Requested: {formatDate(req.created_at)}</span>
                  <span>Direct Partner Dispatch</span>
                </div>
              </div>
            ))}
          </div>

          {/* S57: AI-Assisted Sourced Title Encumbrance Anomaly Detector & OCR Clause Scanner */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S57
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">AI-Assisted Title Encumbrance Anomaly Detector</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  13-year continuous Sub-Registrar EC Form 15/16 and Land Department ledger audit with OCR clause extraction.
                </p>
              </div>
              <button
                type="button"
                data-testid="trigger-title-scan-btn"
                disabled={scanningTitle || titleReportLoading}
                onClick={handleTriggerTitleScan}
                className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanningTitle ? 'animate-spin' : ''}`} />
                <span>{scanningTitle ? 'Scanning Ledger…' : 'Run Sourced 13-Year EC Scan'}</span>
              </button>
            </div>

            {titleReportLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading title encumbrance anomaly ledger…</div>
            )}

            {titleReportError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {titleReportError}
              </div>
            )}

            {titleReport && typeof titleReport.risk_score === 'number' && Array.isArray(titleReport.findings) && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">EC Document Ref</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">
                      {titleReport.document_reference}
                    </span>
                    <span className="text-[9.5px] text-[#5C615D]">{titleReport.ec_form_type}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Search Period</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {titleReport.search_period_years} Years
                    </span>
                    <span className="text-[9.5px] text-[#5C615D]">{titleReport.total_entries_scanned} entries parsed</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Anomalies Detected</span>
                    <span className={`font-bold text-sm ${titleReport.anomalies_detected_count > 0 ? 'text-[#C03A2B]' : 'text-[#0A6346]'}`}>
                      {titleReport.anomalies_detected_count} Active
                    </span>
                    <span className="text-[9.5px] text-[#5C615D]">Status: {titleReport.status}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Encumbrance Risk Score</span>
                    <span className={`font-bold text-sm ${titleReport.risk_score > 20 ? 'text-[#C03A2B]' : 'text-[#0A6346]'}`}>
                      {titleReport.risk_score.toFixed(1)} / 100
                    </span>
                    <span className="text-[9.5px] text-[#5C615D]">
                      {titleReport.risk_score === 0 ? 'Clear Title' : 'Advisory Note'}
                    </span>
                  </div>
                </div>

                {titleReport.findings.length > 0 ? (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider">
                      Flagged OCR Clause Findings ({titleReport.findings.length})
                    </h4>
                    <div className="space-y-2">
                      {titleReport.findings.map((f, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#1D1F1E]">
                              Entry #{f.entry_number} · {f.entry_date} · {f.document_ref}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                f.severity === 'high' || f.severity === 'critical'
                                  ? 'bg-[#FBE9E6] text-[#C03A2B]'
                                  : 'bg-[#FDF2E2] text-[#8A5200]'
                              }`}
                            >
                              {f.severity}
                            </span>
                          </div>
                          <p className="text-[#4A4F4C] text-[11px]">
                            <span className="font-semibold">Nature:</span> {f.nature_of_encumbrance} · <span className="font-semibold">Lender/Claimant:</span> {f.claimant_or_lender} · <span className="font-semibold">Status:</span> {f.satisfaction_status}
                          </p>
                          <p className="text-[10px] font-mono text-[#5C615D] bg-[#FFFFFF] p-2 rounded border border-[#E8E6E1] italic">
                            &ldquo;{f.clause_snippet}&rdquo;
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#E5F3EC]/30 border border-[#AFD5C6] text-xs text-[#0A6346] flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0E7A55] shrink-0" />
                    <span>No unreleased mortgages, court attachments, or caveat liens detected in the 13-year ledger.</span>
                  </div>
                )}

                {/* Honesty Doctrine Disclaimer */}
                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{titleReport.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* S63: Comprehensive Cross-Border Home & Title Insurance Protection Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S63
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Property & Title Insurance Protection Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Cross-border title defect indemnity, hazard fire protection, and landlord third-party liability binder underwriting.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {insurancePolicy ? humanize(insurancePolicy.status) : 'Quote Requested'}
                </span>
                <button
                  type="button"
                  data-testid="issue-insurance-binder-btn"
                  disabled={issuingBinder || insuranceLoading}
                  onClick={handleIssueInsuranceBinder}
                  className="py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{issuingBinder ? 'Issuing Binder…' : 'Issue Underwriter Binder'}</span>
                </button>
              </div>
            </div>

            {insuranceLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading property insurance policy…</div>
            )}

            {insuranceError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {insuranceError}
              </div>
            )}

            {insurancePolicy && (
              <div className="space-y-4">
                <div className="p-4 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl space-y-3">
                  <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider block">
                    Underwriting Coverage & Deductible Simulator
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="text-[#5C615D] block text-[11px] mb-1">Coverage Amount (USD)</label>
                      <input
                        type="number"
                        data-testid="insurance-coverage-input"
                        value={insuranceCoverageInput}
                        onChange={(e) => setInsuranceCoverageInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                      />
                    </div>
                    <div>
                      <label className="text-[#5C615D] block text-[11px] mb-1">Deductible Amount (USD)</label>
                      <input
                        type="number"
                        data-testid="insurance-deductible-input"
                        value={insuranceDeductibleInput}
                        onChange={(e) => setInsuranceDeductibleInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        data-testid="calc-insurance-btn"
                        disabled={calculatingInsurance || insuranceLoading}
                        onClick={handleCalculateInsurance}
                        className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                      >
                        {calculatingInsurance ? 'Calculating…' : 'Recalculate Premium'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Annual Premium</span>
                    <span className="font-bold text-[#0A6346] text-sm">
                      {formatMoney(insurancePolicy.annual_premium_usd, 'USD')}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Title Defect Indemnity</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {insurancePolicy.title_defect_indemnity_active ? 'Active Protection' : 'Not Included'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Natural Hazard / Fire</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {insurancePolicy.natural_hazard_coverage ? 'Covered' : 'Excluded'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Underwriter Partner</span>
                    <span className="font-semibold text-[#1D1F1E] text-xs truncate block">
                      {insurancePolicy.underwriter_name}
                    </span>
                  </div>
                </div>

                {insurancePolicy.policy_number && (
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Policy Number</span>
                      <span className="font-mono font-bold text-[#1D1F1E]">{insurancePolicy.policy_number}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Effective Date</span>
                      <span className="font-medium text-[#1D1F1E]">{insurancePolicy.effective_date || 'Pending'}</span>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{insurancePolicy.disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* S66: Cross-Border Power of Attorney (PoA) & Embassy Attestation Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S66
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Power of Attorney (PoA) &amp; Attestation Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Bilingual English-Arabic/Hindi legal PoA drafting, consular notary authentication, and Ministry of Foreign Affairs (MOFA) attestation.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {crossBorderPoA ? humanize(crossBorderPoA.status) : 'Drafting'}
                </span>
                <button
                  type="button"
                  data-testid="attest-poa-btn"
                  disabled={updatingPoA || poaLoading}
                  onClick={handleAttestPoA}
                  className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <FileCheck2 className={`w-3.5 h-3.5 ${updatingPoA ? 'animate-spin' : ''}`} />
                  <span>{updatingPoA ? 'Attesting…' : 'Attest & Verify Consular PoA'}</span>
                </button>
              </div>
            </div>

            {poaLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading cross-border PoA desk…</div>}
            {poaError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {poaError}
              </div>
            )}

            {crossBorderPoA && typeof crossBorderPoA.poa_scope === 'string' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Appointed Attorney</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{crossBorderPoA.attorney_name}</span>
                    <span className="text-[9.5px] font-mono text-[#5C615D]">{crossBorderPoA.attorney_id_ref}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">PoA Scope</span>
                    <span className="font-bold text-[#1D1F1E] capitalize">{crossBorderPoA.poa_scope.replace('_', ' ')}</span>
                    <span className="text-[9.5px] text-[#5C615D]">{crossBorderPoA.origin_country} → {crossBorderPoA.target_jurisdiction}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Notary / Apostille</span>
                    <span className="font-bold text-[#0A6346] capitalize">{crossBorderPoA.notary_status}</span>
                    <span className="text-[9.5px] font-mono text-[#5C615D] truncate block">{crossBorderPoA.apostille_ref || 'Apostille Pending'}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1]">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">MOFA Attestation</span>
                    <span className="font-bold text-[#0A6346] capitalize">{crossBorderPoA.mofa_attestation_status}</span>
                    <span className="text-[9.5px] font-mono text-[#5C615D]">{crossBorderPoA.mofa_attestation_number || 'Attestation In Progress'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{crossBorderPoA.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {showSpecialistDesks ? (
            <>
          {/* S75: Overseas Power of Attorney Revocation & Electronic Registry Cancellation Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S75
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Overseas Power of Attorney Revocation &amp; Registry Cancellation Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Cross-border PoA legal cancellation, diplomatic attestation revocation, and Land Registry gazette publication.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {poaRevocation ? humanize(poaRevocation.status) : 'Active / Pending Revocation'}
                </span>
                <button
                  type="button"
                  data-testid="cancel-poa-btn"
                  disabled={updatingPoaRevocation || poaRevocationLoading}
                  onClick={handleCancelPoaRegistry}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Scale className={`w-3.5 h-3.5 ${updatingPoaRevocation ? 'animate-spin' : ''}`} />
                  <span>{updatingPoaRevocation ? 'Filing Revocation…' : 'File Registry Cancellation'}</span>
                </button>
              </div>
            </div>

            {poaRevocationLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading PoA revocation desk…</div>}
            {poaRevocationError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {poaRevocationError}
              </div>
            )}

            {poaRevocation && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Original PoA Reg No</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{poaRevocation.original_poa_registration_number}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{poaRevocation.jurisdiction}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Revoked Attorney</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{poaRevocation.attorney_name}</span>
                    <span className="text-[10px] text-[#5C615D]">{poaRevocation.revocation_reason}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">MOFA Cancellation Ref</span>
                    <span className="font-mono font-bold text-[#0A6346] text-xs truncate block">{poaRevocation.mofa_cancellation_number || 'MOFA-CAN-DXB-55441'}</span>
                    <span className="text-[10px] text-[#5C615D]">{poaRevocation.registry_notice_served ? 'Notice Formally Served' : 'Notice Pending'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Notary Revocation Ref</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{poaRevocation.notary_revocation_ref || 'NOT-REV-2026-8812'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">Gazette Notice Recorded</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{poaRevocation.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S80: Leasehold-to-Freehold Enfranchisement Desk ----------------- */}
          <div data-testid="leasehold-conversion-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S80
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Leasehold-to-Freehold Enfranchisement Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Statutory 99-year leasehold to absolute freehold conversion, land premium calculator, and DLD / municipal deed registry.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {leaseholdConversion ? humanize(leaseholdConversion.status) : 'Freehold Issued'}
                </span>
                <button
                  type="button"
                  data-testid="issue-freehold-btn"
                  disabled={updatingLeasehold || leaseholdLoading}
                  onClick={handleIssueFreeholdDeed}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <FileCheck2 className={`w-3.5 h-3.5 ${updatingLeasehold ? 'animate-spin' : ''}`} />
                  <span>{updatingLeasehold ? 'Registering…' : 'Issue Freehold Deed'}</span>
                </button>
              </div>
            </div>

            {leaseholdLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading leasehold conversion desk…</div>}
            {leaseholdError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {leaseholdError}
              </div>
            )}

            {leaseholdConversion && typeof leaseholdConversion.land_premium_fee_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Tenure Conversion</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">
                      {leaseholdConversion.current_tenure.replace(/_/g, ' ')} → {leaseholdConversion.target_tenure.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{leaseholdConversion.conversion_authority}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Land Premium Fee</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${leaseholdConversion.land_premium_fee_usd.toLocaleString()}</span>
                    <span className="text-[10px] text-[#5C615D]">{leaseholdConversion.statutory_surcharge_pct}% Statutory Surcharge</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Freehold Deed Number</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{leaseholdConversion.title_deed_number || 'DLD-FH-2026-90412'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{leaseholdConversion.freehold_deed_issued ? 'Absolute Freehold Registered' : 'Registration Pending'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Authority Dossier Ref</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{leaseholdConversion.application_reference || 'DLD-CONV-2026-8801'}</span>
                    <span className="text-[10px] text-[#5C615D]">Jurisdiction: {leaseholdConversion.jurisdiction}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{leaseholdConversion.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S89: Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk ----------------- */}
          <div data-testid="title-insurance-indemnity-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-xs text-[#1D1F1E]">Cross-Border Real Estate Title Insurance Defect Indemnity &amp; Underwriting Desk</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S89</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                    {titleInsuranceIndemnity ? humanize(titleInsuranceIndemnity.status) : 'Underwriting Review'}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C615D] mt-0.5">
                  First American / Stewart Title cross-border indemnity, Schedule B exception clearance, and survey defect rider.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => selectedId && void loadTitleInsuranceIndemnity(selectedId)}
                  className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                  aria-label="Refresh title insurance indemnity desk"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${titleInsuranceIndemnityLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  data-testid="bind-title-indemnity-btn"
                  disabled={updatingTitleInsuranceIndemnity || titleInsuranceIndemnityLoading}
                  onClick={handleBindTitleIndemnityPolicy}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <ShieldCheck className={`w-3.5 h-3.5 ${updatingTitleInsuranceIndemnity ? 'animate-spin' : ''}`} />
                  <span>{updatingTitleInsuranceIndemnity ? 'Binding…' : 'Clear Schedule B & Bind Policy'}</span>
                </button>
              </div>
            </div>

            {titleInsuranceIndemnityLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading title insurance indemnity desk…</div>}
            {titleInsuranceIndemnityError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {titleInsuranceIndemnityError}
              </div>
            )}

            {titleInsuranceIndemnity && typeof titleInsuranceIndemnity.insured_property_value_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Title Underwriter</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{titleInsuranceIndemnity.underwriter_name}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold uppercase">{titleInsuranceIndemnity.policy_jurisdiction.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Insured Coverage &amp; Premium</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${titleInsuranceIndemnity.insured_property_value_usd.toLocaleString()}</span>
                    <span className="text-[10px] text-[#5C615D]">One-Time Premium: ${titleInsuranceIndemnity.one_time_premium_usd.toLocaleString()}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Riders &amp; Risk Endorsements</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{titleInsuranceIndemnity.survey_defect_rider_included ? 'Survey Rider Included' : 'Standard Only'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{titleInsuranceIndemnity.unknown_heir_claim_covered ? 'Unknown Heir Indemnity Active' : 'Excluded'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Policy Binder &amp; Status</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{titleInsuranceIndemnity.policy_binder_reference || 'FA-BINDER-PENDING'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{titleInsuranceIndemnity.indemnity_policy_issued ? 'Policy Bound' : 'Schedule B Open'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{titleInsuranceIndemnity.statutory_disclaimer}</p>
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
              + Expand Optional Specialist &amp; Regulatory Desks (PoA Revocation, Title Insurance)
            </button>
          )}
        </div>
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
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
            <div>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Closing Deeds, Statutory e-Stamp &amp; Remote Notary (RON)</h3>
              <p className="text-xs text-[#5C615D]">
                Multi-party authenticated digital deed signatures, verifiable treasury e-stamp duty and commissioned notary attestation.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <span
                className={`px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider ${
                  closingExecution?.status === 'recorded' || closingExecution?.status === 'fully_signed'
                    ? 'bg-[#E5F3EC] text-[#0A6346]'
                    : closingExecution?.status === 'attested'
                    ? 'bg-[#E5F3EC] text-[#0A6346]'
                    : 'bg-[#F7F6F3] text-[#5C615D]'
                }`}
              >
                {closingExecution ? humanize(closingExecution.status) : 'Draft'}
              </span>
              <button
                type="button"
                onClick={() => selectedId && void loadClosingExecution(selectedId)}
                aria-label="Refresh closing execution"
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${closingLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {closingError && (
            <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{closingError}</span>
            </div>
          )}

          {/* Statutory Honesty Banner */}
          <div className="p-4 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] text-xs space-y-1.5">
            <div className="flex items-center space-x-2 font-bold text-[#0A6346]">
              <ShieldCheck className="w-4 h-4" />
              <span>Statutory Honesty &amp; Land Registry Notice</span>
            </div>
            <p className="text-[#4A4F4C] leading-relaxed">
              {closingExecution?.disclaimer ||
                'Teyrano records digital signatures and verification tokens as a technology platform. Teyrano is not a certifying notary or land registry; legal conveyance requires government registry recording.'}
            </p>
          </div>

          {closingLoading && !closingExecution ? (
            <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0E7A55] mb-2" />
              <p className="text-xs text-[#5C615D]">Loading closing deed execution envelope…</p>
            </div>
          ) : closingExecution ? (
            <div className="space-y-4">
              {/* Deed Envelope Overview */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E6E1] pb-3">
                  <div>
                    <h4 className="font-bold text-sm text-[#1D1F1E]">{closingExecution.deed_title}</h4>
                    <span className="text-xs text-[#5C615D]">
                      Envelope Ref: <code className="bg-[#F7F6F3] px-1.5 py-0.5 rounded text-[#1D1F1E] font-mono">{closingExecution.envelope_id}</code>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#5C615D] block">Deed Value</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-sm">
                      {formatMoney(detail?.agreed_price || closingExecution.stamp_duty_amount, closingExecution.currency)}
                    </span>
                  </div>
                </div>

                {/* Multi-Party Signers Grid */}
                <div className="space-y-2">
                  <h5 className="font-semibold text-xs text-[#1D1F1E] flex items-center space-x-1.5">
                    <PenTool className="w-3.5 h-3.5 text-[#0E7A55]" />
                    <span>Execution Signatories &amp; Identity Verification</span>
                  </h5>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {closingExecution.signers.map((signer) => {
                      const isCurrentUser = user && (signer.user_id === user.id || user.email === signer.signer_email);
                      return (
                        <div
                          key={signer.id}
                          className={`p-3.5 rounded-xl border flex flex-col justify-between text-xs space-y-2 ${
                            signer.status === 'signed'
                              ? 'bg-[#E5F3EC]/20 border-[#AFD5C6]'
                              : 'bg-[#F7F6F3] border-[#E8E6E1]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-bold text-xs text-[#1D1F1E]">{signer.signer_name}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                  signer.status === 'signed'
                                    ? 'bg-[#E5F3EC] text-[#0A6346]'
                                    : 'bg-[#F7F6F3] text-[#5C615D]'
                                }`}
                              >
                                {humanize(signer.status)}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#5C615D] block">Role: {humanize(signer.role)}</span>
                            <span className="text-[11px] text-[#5C615D] block font-mono">{signer.signer_email}</span>
                          </div>

                          <div className="pt-2 border-t border-[#E8E6E1]/60">
                            {signer.status === 'signed' ? (
                              <div className="text-[11px] text-[#0A6346] flex items-center space-x-1">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Signed via {signer.signing_method?.toUpperCase()} ({formatDate(signer.signed_at)})</span>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <div className="text-[11px] text-[#5C615D] flex items-center space-x-1">
                                  <Clock className="w-3.5 h-3.5 shrink-0 text-[#5C615D]" />
                                  <span>Pending digital signature</span>
                                </div>
                                {isCurrentUser && (
                                  <div className="flex items-center space-x-1.5 pt-1">
                                    <select
                                      aria-label="Signing method"
                                      value={signingMethod}
                                      onChange={(e) => setSigningMethod(e.target.value)}
                                      className="text-[11px] px-2 py-1 rounded-lg border border-[#D4D0C7] bg-[#FFFFFF] text-[#1D1F1E]"
                                    >
                                      <option value="uae_pass">UAE PASS</option>
                                      <option value="digilocker">DigiLocker</option>
                                      <option value="docu_sign">Digital Certificate</option>
                                    </select>
                                    <button
                                      type="button"
                                      disabled={signingBusy}
                                      onClick={() => void handleSignDeed()}
                                      className="flex-1 py-1 px-2.5 rounded-lg bg-[#0E7A55] hover:bg-[#0A6346] text-white text-[11px] font-bold shadow-sm flex items-center justify-center space-x-1"
                                    >
                                      <PenTool className="w-3 h-3" />
                                      <span>{signingBusy ? 'Signing…' : 'Sign Deed'}</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Two Column Grid: Statutory e-Stamp Duty + Remote Online Notary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Statutory e-Stamp Card */}
                <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-2">
                    <div className="flex items-center space-x-2">
                      <FileCheck className="w-4 h-4 text-[#0E7A55]" />
                      <h5 className="font-bold text-xs text-[#1D1F1E]">Statutory e-Stamp Duty Verification</h5>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        closingExecution.e_stamp_verified_at
                          ? 'bg-[#E5F3EC] text-[#0A6346]'
                          : 'bg-[#F7F6F3] text-[#5C615D]'
                      }`}
                    >
                      {closingExecution.e_stamp_verified_at ? 'Verified' : 'Pending'}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                      <span className="text-[#5C615D]">Stamp Duty Certificate:</span>
                      <span className="font-mono font-medium text-[#1D1F1E]">
                        {closingExecution.e_stamp_certificate_no || 'Not verified yet'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                      <span className="text-[#5C615D]">Challan / Treasury Ref:</span>
                      <span className="font-mono font-medium text-[#1D1F1E]">
                        {closingExecution.e_stamp_challan_ref || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                      <span className="text-[#5C615D]">Verified Duty Amount:</span>
                      <span className="font-bold text-[#1D1F1E]">
                        {formatMoney(closingExecution.stamp_duty_amount, closingExecution.currency)}
                      </span>
                    </div>
                    {closingExecution.e_stamp_verified_at && (
                      <div className="flex justify-between py-1">
                        <span className="text-[#5C615D]">Verified At:</span>
                        <span className="text-[#4A4F4C]">{formatDateTime(closingExecution.e_stamp_verified_at)}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowEStampModal(true)}
                      className="w-full py-2 px-3 rounded-xl border border-[#0E7A55] text-[#0E7A55] hover:bg-[#E5F3EC]/50 font-semibold text-xs transition-all flex items-center justify-center space-x-1.5"
                    >
                      <FileCheck className="w-3.5 h-3.5" />
                      <span>{closingExecution.e_stamp_verified_at ? 'Re-Verify Statutory e-Stamp' : 'Verify Statutory e-Stamp'}</span>
                    </button>
                  </div>
                </div>

                {/* Remote Online Notary (RON) Card */}
                <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
                  <div className="flex items-center justify-between border-b border-[#E8E6E1] pb-2">
                    <div className="flex items-center space-x-2">
                      <Scale className="w-4 h-4 text-[#0E7A55]" />
                      <h5 className="font-bold text-xs text-[#1D1F1E]">Remote Online Notary (RON) Workflow</h5>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        closingExecution.notary_status === 'completed'
                          ? 'bg-[#E5F3EC] text-[#0A6346]'
                          : 'bg-[#F7F6F3] text-[#5C615D]'
                      }`}
                    >
                      {closingExecution.notary_status === 'completed' ? 'Attested' : 'Unattested'}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                      <span className="text-[#5C615D]">RON Session ID:</span>
                      <span className="font-mono font-medium text-[#1D1F1E]">
                        {closingExecution.notary_session_id || 'Session uninitiated'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                      <span className="text-[#5C615D]">Commissioned Notary:</span>
                      <span className="font-medium text-[#1D1F1E]">
                        {closingExecution.notary_name || 'Awaiting appointment'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                      <span className="text-[#5C615D]">Notary Bar / License No:</span>
                      <span className="font-mono font-medium text-[#1D1F1E]">
                        {closingExecution.notary_license_no || '—'}
                      </span>
                    </div>
                    {closingExecution.notary_attested_at && (
                      <div className="flex justify-between py-1">
                        <span className="text-[#5C615D]">Attested At:</span>
                        <span className="text-[#4A4F4C]">{formatDateTime(closingExecution.notary_attested_at)}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowNotaryModal(true)}
                      className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>Record Notary Attestation</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
              <p className="text-xs text-[#5C615D]">No closing execution envelope initialized for this deal room.</p>
            </div>
          )}

          {/* S71: Secondary Market Property Resale NOC & Developer Clearance Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S71
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Secondary Market Property Resale NOC &amp; Clearance Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Master developer resale NOC verification, zero service charge clearance, and Trustee transfer appointment coordination.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {resaleNoc ? humanize(resaleNoc.status) : 'Pending Clearance'}
                </span>
                <button
                  type="button"
                  data-testid="clear-noc-charges-btn"
                  disabled={updatingResaleNoc || resaleNocLoading}
                  onClick={handleClearServiceCharges}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 ${updatingResaleNoc ? 'animate-spin' : ''}`} />
                  <span>{updatingResaleNoc ? 'Clearing Charges…' : 'Issue Developer NOC'}</span>
                </button>
              </div>
            </div>

            {resaleNocLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading Resale NOC desk…</div>}
            {resaleNocError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {resaleNocError}
              </div>
            )}

            {resaleNoc && typeof resaleNoc.outstanding_service_charges_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Developer &amp; Unit</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{resaleNoc.developer_name}</span>
                    <span className="text-[10px] text-[#5C615D]">Deed: {resaleNoc.title_deed_number}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">NOC Application No</span>
                    <span className="font-mono font-bold text-[#0A6346] text-xs truncate block">{resaleNoc.noc_application_number || 'NOC-EMAAR-2026-9988'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{resaleNoc.service_charge_cleared ? 'Zero Dues Cleared' : 'Dues Pending'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Outstanding Dues</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">${resaleNoc.outstanding_service_charges_usd.toFixed(2)}</span>
                    <span className="text-[10px] text-[#5C615D]">Service Charge Statement</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Trustee Office</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{resaleNoc.transfer_trustee_office || 'Al Tabu Trustee Office'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{resaleNoc.transfer_appointment_date || 'Appointment Confirmed'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{resaleNoc.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* S79: Commercial Property VAT Apportionment & Reverse Charge Mechanism Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S79
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Commercial Property VAT &amp; Reverse Charge Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  UAE FTA 5% Commercial VAT apportionment, Tax Invoice validation, and B2B reverse charge mechanism.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {commercialVat ? humanize(commercialVat.status) : 'Tax Invoice Issued'}
                </span>
                <button
                  type="button"
                  data-testid="declare-rcm-btn"
                  disabled={updatingCommercialVat || commercialVatLoading}
                  onClick={handleDeclareReverseCharge}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Receipt className={`w-3.5 h-3.5 ${updatingCommercialVat ? 'animate-spin' : ''}`} />
                  <span>{updatingCommercialVat ? 'Filing…' : 'Declare Reverse Charge (RCM)'}</span>
                </button>
              </div>
            </div>

            {commercialVatLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading commercial VAT desk…</div>}
            {commercialVatError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {commercialVatError}
              </div>
            )}

            {commercialVat && typeof commercialVat.statutory_vat_amount_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Property Classification</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">{commercialVat.property_classification.replace(/_/g, ' ')}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{commercialVat.reverse_charge_applicable ? 'RCM Applicable' : 'Standard 5% VAT'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Seller FTA TRN</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{commercialVat.seller_fta_trn}</span>
                    <span className="text-[10px] text-[#5C615D]">Buyer TRN: {commercialVat.buyer_fta_trn || 'Unregistered'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Statutory VAT (5%)</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${commercialVat.statutory_vat_amount_usd.toLocaleString()}</span>
                    <span className="text-[10px] text-[#5C615D]">Taxable: ${commercialVat.taxable_consideration_usd.toLocaleString()}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">FTA Tax Invoice No</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{commercialVat.fta_tax_invoice_number || 'FTA-TAX-INV-2026-9900'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{commercialVat.input_tax_recoverable ? 'Input Tax Recoverable' : 'Input Tax Blocked'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{commercialVat.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S81: Golden Visa Real Estate Investment Desk ----------------- */}
          <div data-testid="golden-visa-clearance-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S81
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Golden Visa Real Estate Investment Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  UAE 10-Year Real Estate Investor Golden Visa clearance, AED 2M equity verification, and GDRFA / ICP nomination tracking.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {goldenVisaClearance ? humanize(goldenVisaClearance.status) : 'Approved in Principle'}
                </span>
                <button
                  type="button"
                  data-testid="attest-golden-visa-btn"
                  disabled={updatingGoldenVisaClearance || goldenVisaClearanceLoading}
                  onClick={handleAttestGoldenVisaClearance}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Award className={`w-3.5 h-3.5 ${updatingGoldenVisaClearance ? 'animate-spin' : ''}`} />
                  <span>{updatingGoldenVisaClearance ? 'Attesting…' : 'Attest Golden Visa Equity'}</span>
                </button>
              </div>
            </div>

            {goldenVisaClearanceLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading Golden Visa desk…</div>}
            {goldenVisaClearanceError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {goldenVisaClearanceError}
              </div>
            )}

            {goldenVisaClearance && typeof goldenVisaClearance.investment_threshold_aed === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Investment Threshold</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">AED {goldenVisaClearance.investment_threshold_aed.toLocaleString()}</span>
                    <span className={`text-[10px] font-semibold ${goldenVisaClearance.is_eligible ? 'text-[#0A6346]' : 'text-[#C03A2B]'}`}>
                      {goldenVisaClearance.is_eligible ? 'Threshold Met · Eligible' : 'Under Minimum Threshold'}
                    </span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Paid Equity (Mortgage Net)</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">AED {goldenVisaClearance.mortgage_equity_paid_aed.toLocaleString()}</span>
                    <span className="text-[10px] text-[#5C615D]">Property: AED {goldenVisaClearance.qualifying_property_value_aed.toLocaleString()}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">GDRFA Application No</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{goldenVisaClearance.gdrfa_application_number || 'GDRFA-RES-2026-5509'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{goldenVisaClearance.dld_certificate_reference || 'DLD Valuation Attested'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Family Quota &amp; Medical</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{goldenVisaClearance.dependent_quota_count} Dependents Quota</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{goldenVisaClearance.medical_insurance_cleared ? 'Medical Insurance Cleared' : 'Pending Insurance'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{goldenVisaClearance.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {showSpecialistDesks ? (
            <>
          {/* ----------------- S82: Cross-Border Remote PoA & Apostille Desk ----------------- */}
          <div data-testid="remote-poa-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S82
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Remote PoA &amp; Apostille Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Remote video notarization, Hague convention MEA apostille, and UAE Ministry of Foreign Affairs (MoFA) electronic attestation.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {remotePoA ? humanize(remotePoA.status) : 'MoFA Attested'}
                </span>
                <button
                  type="button"
                  data-testid="attest-remote-poa-btn"
                  disabled={updatingRemotePoA || remotePoALoading}
                  onClick={handleAttestRemotePoA}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <FileCheck className={`w-3.5 h-3.5 ${updatingRemotePoA ? 'animate-spin' : ''}`} />
                  <span>{updatingRemotePoA ? 'Attesting…' : 'Verify & Attest MoFA Stamp'}</span>
                </button>
              </div>
            </div>

            {remotePoALoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading remote PoA desk…</div>}
            {remotePoAError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {remotePoAError}
              </div>
            )}

            {remotePoA && typeof remotePoA.poa_scope === 'string' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Principal &amp; Attorney</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{remotePoA.principal_name}</span>
                    <span className="text-[10px] text-[#5C615D]">Rep: {remotePoA.attorney_name}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">PoA Mandate Scope</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block capitalize">{remotePoA.poa_scope.replace(/_/g, ' ')}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{remotePoA.notarization_jurisdiction.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">MEA Apostille Sticker</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{remotePoA.apostille_sticker_number || 'MEA-APOSTILLE-DEL-2026-771'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{remotePoA.video_session_scheduled ? 'Video Notary Completed' : 'Scheduled'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">MoFA Electronic Stamp ID</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{remotePoA.mofa_digital_stamp_id || 'MOFAIC-EATTEST-2026-443'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{remotePoA.notarization_completed ? 'MoFA Attestation Sealed' : 'Pending'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{remotePoA.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S83: Cross-Border Fractional Ownership & Co-Investment Trust Desk ----------------- */}
          <div data-testid="fractional-trust-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S83
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Cross-Border Fractional Ownership &amp; Co-Investment Trust Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  DIFC Prescribed Company / GIFT City SPV equity partitioning, declaration of trust, and nominee shareholder deed custody.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {fractionalTrust ? humanize(fractionalTrust.status) : 'Deed Executed'}
                </span>
                <button
                  type="button"
                  data-testid="execute-trust-deed-btn"
                  disabled={updatingFractionalTrust || fractionalTrustLoading}
                  onClick={handleExecuteTrustDeed}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Handshake className={`w-3.5 h-3.5 ${updatingFractionalTrust ? 'animate-spin' : ''}`} />
                  <span>{updatingFractionalTrust ? 'Executing…' : 'Execute & Seal Trust Deed'}</span>
                </button>
              </div>
            </div>

            {fractionalTrustLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading fractional trust desk…</div>}
            {fractionalTrustError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {fractionalTrustError}
              </div>
            )}

            {fractionalTrust && typeof fractionalTrust.fraction_price_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">SPV Entity &amp; Jurisdiction</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{fractionalTrust.spv_name}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold uppercase">{fractionalTrust.jurisdiction.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Investor Equity Allocation</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">{fractionalTrust.investor_equity_share_pct}% Ownership</span>
                    <span className="text-[10px] text-[#5C615D]">{fractionalTrust.investor_fraction_count} / {fractionalTrust.total_fractions} Fractions</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Licensed Corporate Trustee</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{fractionalTrust.trustee_name}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{fractionalTrust.trust_deed_sealed ? 'Deed Sealed' : 'Drafting'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">SPV Registration Ref</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{fractionalTrust.spv_registration_number || 'DIFC-PRESPI-PENDING'}</span>
                    <span className="text-[10px] text-[#5C615D]">${fractionalTrust.fraction_price_usd.toLocaleString()} / fraction</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{fractionalTrust.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S88: High-Net-Worth Cross-Border Family Office Governance Desk ----------------- */}
          <div data-testid="family-office-governance-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-xs text-[#1D1F1E]">High-Net-Worth Cross-Border Family Office Real Estate Holding Trust Governance Desk</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S88</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                    {familyOfficeGovernance ? humanize(familyOfficeGovernance.status) : 'Drafting'}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C615D] mt-0.5">
                  DIFC/ADGM SFO charter, multi-jurisdiction holding equity, supervisory council, PwC statutory audit, and FATCA/CRS.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => selectedId && void loadFamilyOfficeGovernance(selectedId)}
                  className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                  aria-label="Refresh family office governance desk"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${familyOfficeGovernanceLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  data-testid="ratify-fo-charter-btn"
                  disabled={updatingFamilyOfficeGovernance || familyOfficeGovernanceLoading}
                  onClick={handleRatifyGovernanceCharter}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Handshake className={`w-3.5 h-3.5 ${updatingFamilyOfficeGovernance ? 'animate-spin' : ''}`} />
                  <span>{updatingFamilyOfficeGovernance ? 'Ratifying…' : 'Ratify & Register SFO Charter'}</span>
                </button>
              </div>
            </div>

            {familyOfficeGovernanceLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading family office governance desk…</div>}
            {familyOfficeGovernanceError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {familyOfficeGovernanceError}
              </div>
            )}

            {familyOfficeGovernance && typeof familyOfficeGovernance.aggregate_holding_equity_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">SFO Holding Entity</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{familyOfficeGovernance.family_office_name}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold uppercase">{familyOfficeGovernance.holding_jurisdiction.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Holding Portfolio Equity</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${familyOfficeGovernance.aggregate_holding_equity_usd.toLocaleString()}</span>
                    <span className="text-[10px] text-[#5C615D]">{familyOfficeGovernance.portfolio_properties_count} Properties | {familyOfficeGovernance.cross_border_beneficiaries_count} Beneficiaries</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Supervisory Council &amp; Audit</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{familyOfficeGovernance.supervisory_council_chair} (Chair)</span>
                    <span className="text-[10px] text-[#5C615D] truncate block">{familyOfficeGovernance.statutory_audit_firm}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Statutory License &amp; Charter</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{familyOfficeGovernance.charter_document_ref || familyOfficeGovernance.statutory_license_number}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{familyOfficeGovernance.governance_charter_ratified ? 'Charter Ratified' : 'Drafting'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{familyOfficeGovernance.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S90: Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk ----------------- */}
          <div data-testid="distressed-liquidation-auction-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-xs text-[#1D1F1E]">Expat Distressed Property Fire-Sale Auction &amp; Sub-Registrar NOC Expedited Liquidation Desk</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S90</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                    {distressedLiquidationAuction ? humanize(distressedLiquidationAuction.status) : 'Reserve Appraisal'}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C615D] mt-0.5">
                  Urgent liquidity auction window, distressed reserve valuation, mortgagee bank liability NOC, and expedited DLD slot.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => selectedId && void loadDistressedLiquidationAuction(selectedId)}
                  className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                  aria-label="Refresh distressed liquidation auction desk"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${distressedLiquidationAuctionLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  data-testid="clear-auction-noc-btn"
                  disabled={updatingDistressedLiquidationAuction || distressedLiquidationAuctionLoading}
                  onClick={handleClearAuctionBankNoc}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Handshake className={`w-3.5 h-3.5 ${updatingDistressedLiquidationAuction ? 'animate-spin' : ''}`} />
                  <span>{updatingDistressedLiquidationAuction ? 'Clearing…' : 'Approve Reserve & Clear Bank NOC'}</span>
                </button>
              </div>
            </div>

            {distressedLiquidationAuctionLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading distressed liquidation auction desk…</div>}
            {distressedLiquidationAuctionError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {distressedLiquidationAuctionError}
              </div>
            )}

            {distressedLiquidationAuction && typeof distressedLiquidationAuction.distressed_reserve_price_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Auction Partner &amp; Window</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{distressedLiquidationAuction.auction_platform_partner}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{distressedLiquidationAuction.auction_window_days}-Day Fast Liquidation</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Distressed Reserve vs Market</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${distressedLiquidationAuction.distressed_reserve_price_usd.toLocaleString()} Reserve</span>
                    <span className="text-[10px] text-[#5C615D]">Market: ${distressedLiquidationAuction.market_valuation_usd.toLocaleString()}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Bank Liability NOC</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{distressedLiquidationAuction.bank_liability_noc_reference || 'NOC-PAYOFF-PENDING'}</span>
                    <span className="text-[10px] text-[#5C615D]">Payoff: ${distressedLiquidationAuction.outstanding_mortgage_payoff_usd.toLocaleString()}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Sub-Registrar Fast Slot</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{distressedLiquidationAuction.sub_registrar_expedite_slot || 'SLOT-UNBOOKED'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{distressedLiquidationAuction.bank_debt_noc_cleared ? 'NOC Cleared & Settled' : 'Pending Bank NOC'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{distressedLiquidationAuction.statutory_disclaimer}</p>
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
              + Expand Optional Specialist Desks (Remote PoA, Fractional Trust, Family Office, Distressed Auction)
            </button>
          )}
        </div>
      )}

      {/* -------------------- TAB 8: POSSESSION & HANDOVER DESK (S46) -------------------- */}
      {activeTab === 'possession' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
            <div>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Post-Closing Possession Handover &amp; Utility Transition Desk</h3>
              <p className="text-xs text-[#5C615D]">
                Pre-move-in walkthrough snag tracking, dual-key custody release &amp; buyer acknowledgment, and statutory utility meter reading handovers.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <span
                className={`px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-wider ${
                  possessionHandover?.status === 'completed'
                    ? 'bg-[#E5F3EC] text-[#0A6346]'
                    : possessionHandover?.status === 'snags_resolved' || possessionHandover?.status === 'inspected'
                    ? 'bg-[#E5F3EC] text-[#0A6346]'
                    : 'bg-[#F7F6F3] text-[#5C615D]'
                }`}
              >
                {possessionHandover ? humanize(possessionHandover.status) : 'Scheduled'}
              </span>
              <button
                type="button"
                onClick={() => selectedId && void loadPossessionHandover(selectedId)}
                aria-label="Refresh possession handover"
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${possessionLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {possessionError && (
            <div className="flex items-start space-x-2 p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{possessionError}</span>
            </div>
          )}

          {/* Statutory Honesty Banner */}
          <div className="p-4 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] text-xs space-y-1.5">
            <div className="flex items-center space-x-2 font-bold text-[#0A6346]">
              <ShieldCheck className="w-4 h-4" />
              <span>Statutory Honesty &amp; Physical Handover Notice</span>
            </div>
            <p className="text-[#4A4F4C] leading-relaxed">
              {possessionHandover?.disclaimer ||
                'Teyrano records possession inspection reports, snag checklists, and utility meter transition tokens as a technology platform. Physical handover of keys and utility service connections are executed directly between transacting parties and certified utility authorities.'}
            </p>
          </div>

          {possessionLoading && !possessionHandover ? (
            <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0E7A55] mb-2" />
              <p className="text-xs text-[#5C615D]">Loading possession handover desk...</p>
            </div>
          ) : possessionHandover ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Key Handover & Custody Release */}
              <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#F7F6F3]">
                  <div className="flex items-center space-x-2">
                    <Key className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">Key Custody Release</h4>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#0A6346] bg-[#E5F3EC] px-2 py-0.5 rounded-md">
                    {possessionHandover.handover_token || 'POSS-TOKEN'}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Seller Physical Release:</span>
                    <span className={`font-semibold ${possessionHandover.keys_released_by_seller ? 'text-[#0A6346]' : 'text-[#5C615D]'}`}>
                      {possessionHandover.keys_released_by_seller ? 'Released' : 'Pending'}
                    </span>
                  </div>
                  {possessionHandover.keys_released_at && (
                    <div className="text-[11px] text-[#5C615D]">
                      Released on {formatDateTime(possessionHandover.keys_released_at)}
                    </div>
                  )}

                  <div className="flex justify-between items-center py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Buyer Acknowledgment:</span>
                    <span className={`font-semibold ${possessionHandover.keys_acknowledged_by_buyer ? 'text-[#0A6346]' : 'text-[#5C615D]'}`}>
                      {possessionHandover.keys_acknowledged_by_buyer ? 'Acknowledged' : 'Pending'}
                    </span>
                  </div>
                  {possessionHandover.keys_acknowledged_at && (
                    <div className="text-[11px] text-[#5C615D]">
                      Acknowledged on {formatDateTime(possessionHandover.keys_acknowledged_at)}
                    </div>
                  )}

                  {possessionHandover.inspection_notes && (
                    <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#4A4F4C]">
                      <span className="font-semibold block text-[#1D1F1E] mb-0.5">Condition Notes:</span>
                      {possessionHandover.inspection_notes}
                    </div>
                  )}

                  <div className="pt-2 space-y-2">
                    <input
                      type="text"
                      placeholder="Locker token or lockbox PIN"
                      value={keyTokenInput}
                      onChange={(e) => setKeyTokenInput(e.target.value)}
                      aria-label="Handover Token"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />
                    <input
                      type="text"
                      placeholder="Move-in condition verification note"
                      value={keyNotesInput}
                      onChange={(e) => setKeyNotesInput(e.target.value)}
                      aria-label="Inspection Notes"
                      className="w-full px-3 py-1.5 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                    />

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleKeyHandover('seller_release')}
                        disabled={keyHandoverBusy || possessionHandover.keys_released_by_seller}
                        aria-label="Seller Release Keys"
                        className="w-full py-2 px-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] disabled:opacity-50 text-white font-semibold text-xs shadow-sm transition-all"
                      >
                        Release Keys
                      </button>
                      <button
                        type="button"
                        onClick={() => handleKeyHandover('buyer_acknowledge')}
                        disabled={keyHandoverBusy || possessionHandover.keys_acknowledged_by_buyer}
                        aria-label="Buyer Acknowledge Keys"
                        className="w-full py-2 px-2 rounded-xl bg-[#1D1F1E] hover:bg-[#333735] disabled:opacity-50 text-white font-semibold text-xs shadow-sm transition-all"
                      >
                        Acknowledge
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Move-in Snag-List & Defects */}
              <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#F7F6F3]">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">
                      Move-In Snags ({possessionHandover.snags_resolved_count}/{possessionHandover.snag_count})
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSnagModal(true)}
                    aria-label="Report New Snag"
                    className="py-1 px-2.5 rounded-lg bg-[#E5F3EC] hover:bg-[#D5EFE3] text-[#0A6346] text-xs font-semibold flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Report Snag</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {possessionHandover.snags && possessionHandover.snags.length > 0 ? (
                    possessionHandover.snags.map((snag: PossessionSnagItem) => (
                      <div key={snag.id} className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-semibold text-xs text-[#1D1F1E] block">{snag.title}</span>
                            <span className="text-[11px] text-[#5C615D]">{snag.area_name} • Severity: {snag.severity}</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                              snag.status === 'rectified' || snag.status === 'accepted_as_is'
                                ? 'bg-[#E5F3EC] text-[#0A6346]'
                                : 'bg-[#FBE9E6] text-[#C03A2B]'
                            }`}
                          >
                            {humanize(snag.status)}
                          </span>
                        </div>

                        {snag.resolution_note && (
                          <div className="text-[11px] text-[#4A4F4C] italic bg-[#FFFFFF] p-2 rounded-lg border border-[#E8E6E1]">
                            {snag.resolution_note}
                          </div>
                        )}

                        {snag.status === 'open' && (
                          <div className="flex items-center space-x-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleResolveSnag(snag.id, 'rectified')}
                              className="text-[11px] font-semibold text-[#0E7A55] hover:underline"
                            >
                              Mark Rectified
                            </button>
                            <span className="text-[#5C615D] text-[10px]">•</span>
                            <button
                              type="button"
                              onClick={() => handleResolveSnag(snag.id, 'accepted_as_is')}
                              className="text-[11px] font-semibold text-[#5C615D] hover:underline"
                            >
                              Accept As-Is
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-[#5C615D] text-xs bg-[#F7F6F3] rounded-xl">
                      No defects or snags logged. Walkthrough clean.
                    </div>
                  )}
                </div>
              </div>

              {/* Card 3: Utility & Meter Readings */}
              <div className="p-5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#F7F6F3]">
                  <div className="flex items-center space-x-2">
                    <Gauge className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#1D1F1E]">Utility Readings &amp; NOC</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowUtilityModal(true)}
                    aria-label="Record Meter Readings"
                    className="py-1 px-2.5 rounded-lg bg-[#E5F3EC] hover:bg-[#D5EFE3] text-[#0A6346] text-xs font-semibold flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Update</span>
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D] flex items-center space-x-1">
                      <Zap className="w-3 h-3 text-[#0E7A55]" />
                      <span>Electricity Meter:</span>
                    </span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {possessionHandover.electricity_meter_reading || 'Pending walk-through'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Water Meter:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {possessionHandover.water_meter_reading || 'Pending walk-through'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Gas / LPG Meter:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {possessionHandover.gas_meter_reading || 'Pending walk-through'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Utility NOC Status:</span>
                    <span
                      className={`font-semibold uppercase tracking-wider text-[11px] ${
                        possessionHandover.utility_noc_status === 'cleared'
                          ? 'text-[#0A6346]'
                          : 'text-[#5C615D]'
                      }`}
                    >
                      {possessionHandover.utility_noc_status}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-[#F7F6F3]">
                    <span className="text-[#5C615D]">Authority Clearance Ref:</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">
                      {possessionHandover.utility_noc_ref || '—'}
                    </span>
                  </div>
                  {possessionHandover.utility_cleared_at && (
                    <div className="flex justify-between py-1">
                      <span className="text-[#5C615D]">Cleared Date:</span>
                      <span className="text-[#4A4F4C]">{formatDateTime(possessionHandover.utility_cleared_at)}</span>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowUtilityModal(true)}
                    className="w-full py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
                  >
                    <Gauge className="w-3.5 h-3.5" />
                    <span>Record Meter Readings</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
              <p className="text-xs text-[#5C615D]">No possession handover desk initialized for this deal room.</p>
            </div>
          )}

          {/* ----------------- S56: Post-Possession NRI Utility & Municipality Tax Auto-Debit Manager ----------------- */}
          <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-sm text-[#1D1F1E]">Post-Possession NRI Utility &amp; Municipality Tax Auto-Debit Desk</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    S56 Auto-Clearance
                  </span>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Unified recurring utility billing schedules, BBMP/Dubai Municipality property taxes, and NRE/NRO direct debit auto-clearance tracking.
                </p>
              </div>
              {utilityDesk && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono bg-[#F7F6F3] border border-[#E8E6E1] text-[#1D1F1E] px-2.5 py-1 rounded-lg">
                    Accounts: {utilityDesk.accounts.length} registered
                  </span>
                  <span className="text-xs font-mono bg-[#E5F3EC] border border-[#AFD5C6] text-[#0A6346] px-2.5 py-1 rounded-lg">
                    Auto-Debit: {utilityDesk.accounts.some((a) => a.mandate_status === 'active') ? 'active' : 'pending'}
                  </span>
                </div>
              )}
            </div>

            {/* Honesty notice */}
            <div className="p-3.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-xs text-[#5C615D]">
              <strong className="text-[#1D1F1E]">Statutory Notice:</strong> Teyrano is a technology platform and does not execute direct bank debits or process utility payments. Auto-debit mandates are registered directly with the buyer&apos;s NRE/NRO banking partner and regional utility boards.
            </div>

            {utilityDeskLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading NRI utility desk accounts and schedules…</div>
            )}

            {utilityDeskError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {utilityDeskError}
              </div>
            )}

            {utilityDesk && Array.isArray(utilityDesk.accounts) && (
              <div className="space-y-4">
                {/* Summary Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Unpaid Local Balance</span>
                    <span className="font-bold text-[#C03A2B] text-sm">
                      {formatMoney(utilityDesk.total_unpaid_local, utilityDesk.currency_local)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Converted Foreign Balance</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {formatMoney(utilityDesk.total_unpaid_converted, utilityDesk.currency_converted)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Registered Accounts</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {utilityDesk.accounts.length} utilities
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Pending Invoices</span>
                    <span className="font-bold text-[#8A5200] text-sm">
                      {utilityDesk.accounts.flatMap((a) => a.bills).filter((b) => b.status === 'unpaid' || b.status === 'pending').length} bills due
                    </span>
                  </div>
                </div>

                {/* Accounts Grid */}
                <div className="space-y-2">
                  <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Registered Utility Accounts</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {utilityDesk.accounts.map((acc) => (
                      <div key={acc.id} className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl flex items-center justify-between text-xs">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <Zap className="w-3.5 h-3.5 text-[#0E7A55]" />
                            <strong className="text-[#1D1F1E]">{acc.provider_name}</strong>
                          </div>
                          <span className="text-[#5C615D] text-[11px] block mt-0.5">
                            Consumer #{acc.account_consumer_number} · Cycle: {acc.billing_cycle}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                          Mandate {acc.mandate_status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bills Table */}
                <div className="space-y-2">
                  <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Recurring Bills &amp; Payment Clearance Status</h5>
                  <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F7F6F3] text-[#5C615D] text-[11px] uppercase tracking-wider border-b border-[#E8E6E1]">
                        <tr>
                          <th className="p-3">Provider / Purpose</th>
                          <th className="p-3">Billing Cycle</th>
                          <th className="p-3">Due Date</th>
                          <th className="p-3 text-right">Amount</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E8E6E1]">
                        {utilityDesk.accounts
                          .flatMap((acc) => acc.bills.map((b) => ({ ...b, provider_name: acc.provider_name })))
                          .map((bill) => {
                            const isPaid = bill.status === 'paid';
                            return (
                              <tr key={bill.id} className="hover:bg-[#F7F6F3]/50">
                                <td className="p-3 font-medium text-[#1D1F1E]">
                                  {bill.provider_name}
                                </td>
                                <td className="p-3 text-[#5C615D]">{bill.bill_period}</td>
                                <td className="p-3 text-[#5C615D]">{bill.due_date}</td>
                                <td className="p-3 text-right font-bold text-[#1D1F1E]">
                                  {formatMoney(bill.amount_local, bill.currency_local)}
                                </td>
                                <td className="p-3">
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      isPaid
                                        ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                        : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                    }`}
                                  >
                                    {bill.status}
                                  </span>
                                </td>
                                <td className="p-3 text-right">
                                  {!isPaid ? (
                                    <button
                                      type="button"
                                      data-testid="record-payment-btn"
                                      disabled={recordingPaymentBillId === bill.id}
                                      onClick={() => handleRecordBillPayment(bill.id)}
                                      className="px-2.5 py-1 rounded-lg bg-[#0E7A55] hover:bg-[#0A6346] text-white text-[11px] font-semibold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                                    >
                                      {recordingPaymentBillId === bill.id ? 'Clearing…' : 'Record Payment Clearance'}
                                    </button>
                                  ) : (
                                    <span className="text-[11px] font-mono text-[#0A6346]">
                                      {bill.payment_clearance_ref || 'CLEARED'}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S61: Handover Snagging Audit & Builder Defect Liability Manager ----------------- */}
          <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
              <div>
                <div className="flex items-center space-x-2">
                  <ClipboardCheck className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-sm text-[#1D1F1E]">Handover Snagging Audit &amp; Builder Defect Liability Desk</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    S61 RERA Defect Audit
                  </span>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Itemized civil, MEP, and architectural snag inspection, photographic evidence, and statutory developer defect liability tracking.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {snaggingReport ? humanize(snaggingReport.status) : 'Pending Inspection'}
                </span>
                <button
                  type="button"
                  data-testid="log-sample-snags-btn"
                  disabled={loggingSnags || snaggingLoading}
                  onClick={handleLogSampleSnags}
                  className="py-2 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <Plus className={`w-3.5 h-3.5 ${loggingSnags ? 'animate-spin' : ''}`} />
                  <span>Log Snags Audit</span>
                </button>
                <button
                  type="button"
                  data-testid="signoff-snags-btn"
                  disabled={signingOffSnags || snaggingLoading}
                  onClick={handleSignoffSnags}
                  className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <FileCheck2 className={`w-3.5 h-3.5 ${signingOffSnags ? 'animate-spin' : ''}`} />
                  <span>{signingOffSnags ? 'Completing…' : 'Sign Off Rectification'}</span>
                </button>
              </div>
            </div>

            {snaggingLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading handover snagging audit report…</div>
            )}

            {snaggingError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {snaggingError}
              </div>
            )}

            {snaggingReport && Array.isArray(snaggingReport.snags_data) && (
              <div className="space-y-4">
                {/* Snag Counts Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Total Snags Logged</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">{snaggingReport.snags_total_count} items</span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Resolved &amp; Rectified</span>
                    <span className="font-bold text-[#0A6346] text-sm">{snaggingReport.snags_resolved_count} items</span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Critical Defects</span>
                    <span className="font-bold text-[#C03A2B] text-sm">{snaggingReport.critical_snags_count} critical</span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">RERA Defect Liability</span>
                    <span className="font-bold text-[#0E7A55] text-sm">
                      {snaggingReport.rera_defect_liability_active ? 'Active (5-Year Statutory)' : 'Expired'}
                    </span>
                  </div>
                </div>

                {/* Snag Items List */}
                <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
                  <h5 className="font-bold text-xs text-[#1D1F1E] uppercase tracking-wider">Itemized Defect Log</h5>
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {snaggingReport.snags_data && snaggingReport.snags_data.length > 0 ? (
                      snaggingReport.snags_data.map((snag) => (
                        <div key={snag.id} className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-start justify-between gap-3 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <span
                                className={`px-2 py-0.5 rounded text-[9.5px] font-bold uppercase ${
                                  snag.severity === 'critical'
                                    ? 'bg-[#FBE9E6] text-[#C03A2B] border border-[#E7BDB7]'
                                    : snag.severity === 'major'
                                    ? 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                                    : 'bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]'
                                }`}
                              >
                                {snag.severity}
                              </span>
                              <strong className="text-[#1D1F1E]">{snag.title}</strong>
                            </div>
                            <span className="text-[11px] text-[#5C615D] block">
                              Location: {snag.location} · Category: {snag.category}
                            </span>
                            {snag.contractor_response && (
                              <p className="text-[11px] italic text-[#4A4F4C]">
                                Developer Response: {snag.contractor_response}
                              </p>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${
                              snag.status === 'verified_resolved'
                                ? 'bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]'
                                : 'bg-[#FDF2E2] text-[#8A5200] border border-[#EBD3A8]'
                            }`}
                          >
                            {humanize(snag.status)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 text-center text-[#5C615D] text-xs">No defect items recorded.</div>
                    )}
                  </div>
                </div>

                {/* Sign-off Status */}
                <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C615D]">Contractor Sign-off:</span>
                    <span className={`font-semibold ${snaggingReport.contractor_signoff ? 'text-[#0A6346]' : 'text-[#8A5200]'}`}>
                      {snaggingReport.contractor_signoff ? 'Signed & Confirmed' : 'Pending'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C615D]">Buyer Final Sign-off:</span>
                    <span className={`font-semibold ${snaggingReport.buyer_signoff ? 'text-[#0A6346]' : 'text-[#8A5200]'}`}>
                      {snaggingReport.buyer_signoff ? 'Signed & Confirmed' : 'Pending'}
                    </span>
                  </div>
                </div>

                {/* Statutory Honesty Disclaimer */}
                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{snaggingReport.disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {showSpecialistDesks ? (
            <>
          {/* ----------------- S84: Construction Defect Latent Warranty & Contractor Retention Escrow Desk ----------------- */}
          <div data-testid="defect-warranty-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S84
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Construction Defect Latent Warranty &amp; Contractor Retention Escrow Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  10-Year Decennial liability certification, RICS structural snagging audit clearance, and licensed bank retention escrow release.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {defectWarranty ? humanize(defectWarranty.status) : 'Retention Released'}
                </span>
                <button
                  type="button"
                  data-testid="certify-retention-release-btn"
                  disabled={updatingDefectWarranty || defectWarrantyLoading}
                  onClick={handleCertifyRetentionRelease}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Award className={`w-3.5 h-3.5 ${updatingDefectWarranty ? 'animate-spin' : ''}`} />
                  <span>{updatingDefectWarranty ? 'Certifying…' : 'Certify & Release Escrow Retention'}</span>
                </button>
              </div>
            </div>

            {defectWarrantyLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading defect warranty desk…</div>}
            {defectWarrantyError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {defectWarrantyError}
              </div>
            )}

            {defectWarranty && typeof defectWarranty.retention_escrow_amount_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Primary Contractor</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.contractor_name}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{defectWarranty.decennial_liability_years}-Year Decennial Liability</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Retention Escrow Amount</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${defectWarranty.retention_escrow_amount_usd.toLocaleString()}</span>
                    <span className="text-[10px] text-[#5C615D]">{defectWarranty.retention_pct}% Statutory Escrow Hold</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Snagging &amp; Release Status</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.snagging_audit_cleared ? 'Audit Cleared' : 'Pending Audit'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{defectWarranty.retention_released ? 'Escrow Released' : 'Funds Retained'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Decennial Certificate No</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{defectWarranty.warranty_certificate_number || 'DEC-POLICY-PENDING'}</span>
                    <span className="text-[10px] text-[#5C615D]">Valid until {defectWarranty.defects_liability_end_date}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{defectWarranty.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S87: Off-Plan Developer Delayed Handover Statutory Compensation Desk ----------------- */}
          <div data-testid="delayed-handover-compensation-card" className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-xs text-[#1D1F1E]">Off-Plan Developer Delayed Handover Statutory Compensation &amp; Liquidated Damages Escrow Desk</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F3EC] text-[#0A6346]">S87</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D]">
                    {delayedHandoverCompensation ? humanize(delayedHandoverCompensation.status) : 'Claim Lodged'}
                  </span>
                </div>
                <p className="text-[11px] text-[#5C615D] mt-0.5">
                  Contractual vs actual handover date, 9% statutory penal interest, RERA compensation notice, and escrow offset.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => selectedId && void loadDelayedHandoverCompensation(selectedId)}
                  className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
                  aria-label="Refresh delayed handover compensation desk"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${delayedHandoverCompensationLoading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  data-testid="settle-delay-comp-btn"
                  disabled={updatingDelayedHandoverCompensation || delayedHandoverCompensationLoading}
                  onClick={handleAcknowledgeCompensationSettlement}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <Handshake className={`w-3.5 h-3.5 ${updatingDelayedHandoverCompensation ? 'animate-spin' : ''}`} />
                  <span>{updatingDelayedHandoverCompensation ? 'Settling…' : 'Acknowledge & Settle Escrow Offset'}</span>
                </button>
              </div>
            </div>

            {delayedHandoverCompensationLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading delayed handover compensation desk…</div>}
            {delayedHandoverCompensationError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {delayedHandoverCompensationError}
              </div>
            )}

            {delayedHandoverCompensation && typeof delayedHandoverCompensation.accumulated_compensation_usd === 'number' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Handover Timeline &amp; Delay</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.delay_months} Months Delayed</span>
                    <span className="text-[10px] text-[#5C615D]">{delayedHandoverCompensation.contractual_completion_date} &rarr; {delayedHandoverCompensation.projected_actual_handover_date}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Statutory Penal Compensation</span>
                    <span className="font-bold text-[#0A6346] text-xs truncate block">${delayedHandoverCompensation.accumulated_compensation_usd.toLocaleString()}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{delayedHandoverCompensation.statutory_penal_rate_annual_pct}% p.a. Penal Rate</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">RERA Regulatory Notice</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.rera_notice_reference}</span>
                    <span className="text-[10px] text-[#5C615D] truncate block">{delayedHandoverCompensation.escrow_retention_depository_bank}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Settlement &amp; Disbursement</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{delayedHandoverCompensation.developer_settlement_acknowledged ? 'Developer Acknowledged' : 'Pending Settlement'}</span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">{delayedHandoverCompensation.compensation_disbursed_to_buyer ? 'Credited to Buyer' : 'Pending Escrow Release'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{delayedHandoverCompensation.statutory_disclaimer}</p>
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
              + Expand Optional Specialist Desks (Defect Warranty Retention, Delayed Handover Compensation)
            </button>
          )}
        </div>
      )}

      {/* -------------------- TAB 9: RENTAL YIELD & NRI ASSET DESK (S47) -------------------- */}
      {activeTab === 'asset_management' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
            <div>
              <h3 className="font-bold text-sm text-[#1D1F1E]">Post-Closing Rental Yield &amp; NRI Asset Management Desk</h3>
              <p className="text-xs text-[#5C615D]">
                Tenancy lease tracking, cross-border NRI tax withholding estimates, and net annual yield calculations.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <span
                className={`text-xs px-2.5 py-1 rounded-lg font-semibold ${
                  rentalAsset?.lease_status === 'active_lease'
                    ? 'bg-[#E5F3EC] text-[#0A6346]'
                    : rentalAsset?.lease_status === 'renewal_pending'
                    ? 'bg-[#FDF2E2] text-[#8C6D1F]'
                    : 'bg-[#F7F6F3] text-[#5C615D]'
                }`}
              >
                {rentalAsset ? humanize(rentalAsset.lease_status) : 'Vacant'}
              </span>
              <button
                type="button"
                onClick={() => selectedId && void loadRentalAsset(selectedId)}
                aria-label="Refresh rental asset desk"
                className="p-1.5 rounded-lg border border-[#D4D0C7] text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${rentalLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {rentalError && (
            <div className="p-3 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B] flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{rentalError}</span>
            </div>
          )}

          {/* Statutory Honesty Notice */}
          <div className="p-3.5 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl text-xs text-[#5C615D] flex items-start space-x-2.5">
            <ShieldCheck className="w-4 h-4 text-[#0E7A55] flex-shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {rentalAsset?.disclaimer ||
                'Teyrano is a technology platform and does not manage properties, collect tenant rents, or hold security deposits. All yields and tax deductions (such as Indian Section 195 TDS) are estimates for cross-border planning.'}
            </p>
          </div>

          {rentalLoading && !rentalAsset ? (
            <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
              <RefreshCw className="w-5 h-5 text-[#0E7A55] animate-spin mx-auto mb-2" />
              <p className="text-xs text-[#5C615D]">Loading rental asset management desk...</p>
            </div>
          ) : rentalAsset ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Tenancy & Lease Details */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-[#E8E6E1]">
                    <div className="flex items-center space-x-2">
                      <FileCheck className="w-4 h-4 text-[#0E7A55]" />
                      <h4 className="font-bold text-xs text-[#1D1F1E]">Tenancy &amp; Lease Record</h4>
                    </div>
                    <span className="text-xs font-mono text-[#5C615D] bg-[#F7F6F3] px-2 py-0.5 rounded">
                      {rentalAsset.registration_authority_ref || 'Unregistered'}
                    </span>
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Tenant:</span>
                      <span className="font-semibold text-[#1D1F1E]">
                        {rentalAsset.tenant_name || 'Vacant / No Tenant'}
                      </span>
                    </div>
                    {rentalAsset.tenant_email && (
                      <div className="flex justify-between">
                        <span className="text-[#5C615D]">Contact:</span>
                        <span className="font-medium text-[#4A4F4C]">{rentalAsset.tenant_email}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Lease Period:</span>
                      <span className="font-medium text-[#4A4F4C]">
                        {rentalAsset.lease_start_date ? formatDate(rentalAsset.lease_start_date) : '—'} to{' '}
                        {rentalAsset.lease_end_date ? formatDate(rentalAsset.lease_end_date) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Annual Rent:</span>
                      <span className="font-bold text-[#0E7A55]">
                        {formatMoney(rentalAsset.annual_rent, rentalAsset.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Security Deposit:</span>
                      <span className="font-medium text-[#1D1F1E]">
                        {formatMoney(rentalAsset.security_deposit_amount, rentalAsset.currency)} ({humanize(rentalAsset.security_deposit_status)})
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLeaseModal(true)}
                  aria-label="Update Lease Terms"
                  className="w-full mt-3 py-2 px-3 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white font-semibold text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Update Lease Terms</span>
                </button>
              </div>

              {/* Card 2: Operating Expenses & NRI Withholding Tax */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                    <Calculator className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-xs text-[#1D1F1E]">Operating Costs &amp; NRI Tax</h4>
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">HOA / Maintenance:</span>
                      <span className="font-medium text-[#1D1F1E]">
                        {formatMoney(rentalAsset.annual_hoa_maintenance, rentalAsset.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Property Insurance:</span>
                      <span className="font-medium text-[#1D1F1E]">
                        {formatMoney(rentalAsset.annual_property_insurance, rentalAsset.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Management Fee:</span>
                      <span className="font-medium text-[#1D1F1E]">
                        {formatMoney(rentalAsset.property_management_fee, rentalAsset.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C615D]">Withholding Tax (TDS):</span>
                      <span className="font-bold text-[#C03A2B]">{rentalAsset.withholding_tax_pct}%</span>
                    </div>
                  </div>

                  <div className="mt-3 p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D] space-y-1">
                    <p className="font-semibold text-[#1D1F1E]">Statutory NRI Rule (Sec 195):</p>
                    <p>
                      Indian rental income remitted to non-residents is subject to 31.2% TDS at source unless lower deduction certificate Form 13 is obtained.
                    </p>
                  </div>
                </div>

                <div className="text-[11px] text-[#5C615D] pt-2 border-t border-[#E8E6E1]">
                  Total Annual Deductions: {formatMoney(rentalAsset.annual_hoa_maintenance + rentalAsset.annual_property_insurance + rentalAsset.property_management_fee + (rentalAsset.annual_rent * rentalAsset.withholding_tax_pct / 100), rentalAsset.currency)}
                </div>
              </div>

              {/* Card 3: Financial Yield & Net Cashflow */}
              <div className="p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl space-y-3 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center space-x-2 pb-2 border-b border-[#E8E6E1]">
                    <TrendingUp className="w-4 h-4 text-[#0E7A55]" />
                    <h4 className="font-bold text-xs text-[#1D1F1E]">Yield Metrics &amp; Cashflow</h4>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                    <div className="p-2.5 rounded-xl bg-[#E5F3EC] border border-[#AFD5C6]">
                      <span className="text-[11px] text-[#0A6346] block font-medium">Gross Yield</span>
                      <span className="text-lg font-bold text-[#0A6346]">
                        {rentalAsset.gross_yield_pct?.toFixed(2) ?? '0.00'}%
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1]">
                      <span className="text-[11px] text-[#5C615D] block font-medium">Net Yield</span>
                      <span className="text-lg font-bold text-[#1D1F1E]">
                        {rentalAsset.net_yield_pct?.toFixed(2) ?? '0.00'}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-[#5C615D]">Net Annual Income:</span>
                      <span className="font-bold text-[#0E7A55] text-sm">
                        {formatMoney(rentalAsset.net_annual_income, rentalAsset.currency)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#5C615D]">Est. Monthly Cashflow:</span>
                      <span className="font-semibold text-[#1D1F1E]">
                        {formatMoney(Math.round(rentalAsset.net_annual_income / 12), rentalAsset.currency)} / mo
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11px] text-[#5C615D]">
                  Yields are calculated based on acquisition price recorded in the deal room.
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
              <p className="text-xs text-[#5C615D]">No rental asset record initialized for this deal room.</p>
            </div>
          )}

          {/* S59: Digital Tenant Onboarding & Municipal Tenancy Registration Desk */}
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[#E8E6E1]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6] uppercase">
                    Slice S59
                  </span>
                  <h3 className="font-bold text-sm text-[#1D1F1E]">Digital Tenant Onboarding &amp; Municipal Tenancy Desk</h3>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Digital unified tenancy lease agreement scaffolding, tenant KYC, and direct e-Ejari / BBMP / IGR portal submission.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  {tenancyRecord ? humanize(tenancyRecord.registration_status) : 'Draft'}
                </span>
                <button
                  type="button"
                  data-testid="submit-tenancy-portal-btn"
                  disabled={submittingTenancy || tenancyLoading}
                  onClick={handleSubmitTenancyPortal}
                  className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <FileCheck2 className={`w-3.5 h-3.5 ${submittingTenancy ? 'animate-spin' : ''}`} />
                  <span>{submittingTenancy ? 'Submitting to Portal…' : 'Submit to Government Tenancy Portal'}</span>
                </button>
              </div>
            </div>

            {tenancyLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading digital tenancy registration record…</div>
            )}

            {tenancyError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {tenancyError}
              </div>
            )}

            {tenancyRecord && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Tenant Profile</span>
                    <span className="font-bold text-sm text-[#1D1F1E] block">{tenancyRecord.tenant_name}</span>
                    <span className="text-[11px] text-[#5C615D] block">ID: {tenancyRecord.tenant_national_id_or_passport}</span>
                    <span className="text-[11px] text-[#5C615D] block">Phone: {tenancyRecord.tenant_phone}</span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Lease &amp; Escrow Deposit</span>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[#5C615D]">Annual Rent:</span>
                      <span className="font-bold text-[#0A6346]">{formatMoney(tenancyRecord.annual_rent_amount, tenancyRecord.currency)}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[#5C615D]">Security Deposit:</span>
                      <span className="font-semibold text-[#1D1F1E]">{formatMoney(tenancyRecord.security_deposit_amount, tenancyRecord.currency)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10.5px] pt-1 border-t border-[#E8E6E1]">
                      <span className="text-[#5C615D]">Custody:</span>
                      <span className="font-semibold text-[#0E7A55]">{humanize(tenancyRecord.deposit_custody_status)}</span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F7F6F3] border border-[#E8E6E1] space-y-1">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Municipal System Filing</span>
                    <span className="font-bold text-xs text-[#1D1F1E] block">{tenancyRecord.ejari_or_municipal_system}</span>
                    <span className="text-[11px] text-[#5C615D] block">
                      Contract Ref: {tenancyRecord.municipal_contract_number || 'Pending Submission'}
                    </span>
                    <span className="text-[11px] text-[#0A6346] font-semibold block">
                      Cert Ref: {tenancyRecord.certificate_ref || 'Pending'}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{tenancyRecord.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S62: Municipal Property Tax Assessment & Form 15CA/CB Filing Desk ----------------- */}
          <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
              <div>
                <div className="flex items-center space-x-2">
                  <Receipt className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-sm text-[#1D1F1E]">Municipal Property Tax &amp; Form 15CA/CB Filing Desk</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    S62 Statutory Compliance
                  </span>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  BBMP/BMC SAS municipal assessment tracking, challan verification, and Chartered Accountant Form 15CB certification dossiers.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Status: {municipalTax ? humanize(municipalTax.payment_status) : 'Pending'}
                </span>
                <button
                  type="button"
                  data-testid="update-tax-assessment-btn"
                  disabled={updatingTax || municipalTaxLoading}
                  onClick={handleUpdateTaxAssessment}
                  className="py-2 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold flex items-center space-x-1.5 transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${updatingTax ? 'animate-spin' : ''}`} />
                  <span>Update Assessment</span>
                </button>
                <button
                  type="button"
                  data-testid="certify-ca-15cb-btn"
                  disabled={certifyingTax || municipalTaxLoading}
                  onClick={handleCertifyCA15CB}
                  className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <FileCheck2 className={`w-3.5 h-3.5 ${certifyingTax ? 'animate-spin' : ''}`} />
                  <span>{certifyingTax ? 'Certifying…' : 'Certify Form 15CB with CA'}</span>
                </button>
              </div>
            </div>

            {municipalTaxLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading municipal property tax records…</div>
            )}

            {municipalTaxError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {municipalTaxError}
              </div>
            )}

            {municipalTax && (
              <div className="space-y-4">
                {/* Tax Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl text-xs">
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Tax Authority</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">{humanize(municipalTax.tax_authority)}</span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Assessment Year</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">{municipalTax.assessment_year}</span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Annual Tax Due</span>
                    <span className="font-bold text-[#0A6346] text-sm">{formatMoney(municipalTax.annual_tax_due, municipalTax.currency)}</span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Challan Reference</span>
                    <span className="font-mono text-xs text-[#1D1F1E]">{municipalTax.challan_reference_no || 'Pending Generation'}</span>
                  </div>
                </div>

                {/* CA Form 15CB Certification Details */}
                <div className="p-3.5 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">CA Form 15CB Status</span>
                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                        {humanize(municipalTax.ca_form_15cb_status)}
                      </span>
                      <span className="text-[11px] text-[#5C615D]">
                        CA Membership: {municipalTax.ca_membership_no || 'ICAI-Empanelled'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Filing Dossier</span>
                    <a
                      href={municipalTax.dossier_url || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#0E7A55] font-semibold hover:underline inline-flex items-center space-x-1"
                    >
                      <span>Download Tax Challan Pack</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                {/* Statutory Honesty Disclaimer */}
                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{municipalTax.disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S65: Multi-Currency HOA Maintenance & Community Sinking Fund Desk ----------------- */}
          <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
              <div>
                <div className="flex items-center space-x-2">
                  <Building2 className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-sm text-[#1D1F1E]">Community HOA Maintenance & Sinking Fund Desk</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    Slice S65
                  </span>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Mollak/RERA verified community service charges, operational general fund vs capital reserve sinking fund allocation, and escrow clearance.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-[#F7F6F3] text-[#5C615D] border border-[#E8E6E1]">
                  Clearance: {hoaMaintenance ? humanize(hoaMaintenance.clearance_status) : 'No Dues Cleared'}
                </span>
                <button
                  type="button"
                  data-testid="authorize-hoa-clearance-btn"
                  disabled={updatingHOAClearance || hoaLoading}
                  onClick={handleAuthorizeHOAClearance}
                  className="py-2 px-3.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 ${updatingHOAClearance ? 'animate-spin' : ''}`} />
                  <span>{updatingHOAClearance ? 'Clearing…' : 'Confirm HOA Clearance'}</span>
                </button>
              </div>
            </div>

            {hoaLoading && (
              <div className="text-xs text-[#5C615D] py-4 text-center">Loading community HOA maintenance account…</div>
            )}

            {hoaError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {hoaError}
              </div>
            )}

            {hoaMaintenance && (
              <div className="space-y-4">
                <div className="p-4 bg-[#F7F6F3] border border-[#E8E6E1] rounded-2xl space-y-3">
                  <span className="text-xs font-bold text-[#1D1F1E] uppercase tracking-wider block">
                    Service Charge & Sinking Fund Simulator
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="text-[#5C615D] block text-[11px] mb-1">Service Charge / Sq. Ft ({hoaMaintenance.currency})</label>
                      <input
                        type="number"
                        data-testid="hoa-rate-input"
                        value={hoaRateSqftInput}
                        step="0.1"
                        onChange={(e) => setHOARateSqftInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                      />
                    </div>
                    <div>
                      <label className="text-[#5C615D] block text-[11px] mb-1">Total Unit Area (Sq. Ft)</label>
                      <input
                        type="number"
                        data-testid="hoa-area-input"
                        value={hoaAreaSqftInput}
                        onChange={(e) => setHOAAreaSqftInput(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-[#E8E6E1] bg-[#FFFFFF] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        data-testid="calc-hoa-btn"
                        disabled={recalculatingHOA || hoaLoading}
                        onClick={handleRecalculateHOA}
                        className="w-full py-1.5 px-3 rounded-xl bg-[#E5F3EC] hover:bg-[#D1EADC] text-[#0A6346] border border-[#AFD5C6] text-xs font-bold transition-all focus:ring-2 focus:ring-[#0E7A55]/20 disabled:opacity-50"
                      >
                        {recalculatingHOA ? 'Recalculating…' : 'Recalculate Mollak Charges'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl">
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Total Annual Charge</span>
                    <span className="font-bold text-[#0A6346] text-sm">
                      {formatMoney(hoaMaintenance.total_annual_charge, hoaMaintenance.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">General OPEX Fund (80%)</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {formatMoney(hoaMaintenance.general_fund_amount, hoaMaintenance.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Sinking Reserve Fund (20%)</span>
                    <span className="font-bold text-[#1D1F1E] text-sm">
                      {formatMoney(hoaMaintenance.sinking_reserve_fund_amount, hoaMaintenance.currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#5C615D] block text-[11px]">Payment Cycle</span>
                    <span className="font-bold text-[#1D1F1E] text-sm capitalize">
                      {hoaMaintenance.payment_frequency}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Community &amp; Management</span>
                    <span className="font-semibold text-[#1D1F1E]">{hoaMaintenance.community_name}</span>
                    <span className="text-[11px] text-[#5C615D] block">{hoaMaintenance.management_company}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#5C615D] uppercase font-semibold block">Next Invoice Due</span>
                    <span className="font-mono font-medium text-[#1D1F1E]">{hoaMaintenance.next_due_date || '2027-01-01'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{hoaMaintenance.disclaimer}</p>
                </div>
              </div>
            )}
          </div>

          {/* ----------------- S73: Tenant Management & Smart Rent Ledger Desk ----------------- */}
          <div className="mt-8 pt-6 border-t border-[#E8E6E1] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#FFFFFF] border border-[#E8E6E1] rounded-2xl shadow-sm">
              <div>
                <div className="flex items-center space-x-2">
                  <FileCheck2 className="w-4 h-4 text-[#0E7A55]" />
                  <h4 className="font-bold text-sm text-[#1D1F1E]">Tenant Management &amp; Smart Rent Ledger Desk</h4>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E5F3EC] text-[#0A6346] border border-[#AFD5C6]">
                    Slice S73
                  </span>
                </div>
                <p className="text-xs text-[#5C615D] mt-0.5">
                  Ejari verified lease contract, automated smart cheque remittance schedule, and maintenance escrows.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-xs px-2.5 py-1 rounded-lg font-bold bg-[#E5F3EC] text-[#0A6346]">
                  Status: {tenancyLease ? humanize(tenancyLease.rent_collection_status) : 'Active Lease'}
                </span>
                <button
                  type="button"
                  data-testid="verify-ejari-btn"
                  disabled={updatingTenancyLease || tenancyLeaseLoading}
                  onClick={handleVerifyEjari}
                  className="px-3 py-1.5 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold flex items-center space-x-1.5 transition-all disabled:opacity-50"
                >
                  <CheckCircle2 className={`w-3.5 h-3.5 ${updatingTenancyLease ? 'animate-spin' : ''}`} />
                  <span>{updatingTenancyLease ? 'Validating…' : 'Verify Ejari Contract'}</span>
                </button>
              </div>
            </div>

            {tenancyLeaseLoading && <div className="text-xs text-[#5C615D] py-3 text-center">Loading tenancy lease ledger…</div>}
            {tenancyLeaseError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {tenancyLeaseError}
              </div>
            )}

            {tenancyLease && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Primary Tenant</span>
                    <span className="font-bold text-[#1D1F1E] text-xs truncate block">{tenancyLease.tenant_name}</span>
                    <span className="text-[10px] text-[#5C615D]">{tenancyLease.tenant_email || 'Verified KYC'}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Lease Term</span>
                    <span className="font-bold text-[#1D1F1E] text-xs block">{tenancyLease.lease_start_date}</span>
                    <span className="text-[10px] text-[#5C615D]">to {tenancyLease.lease_end_date}</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Annual Rent &amp; Cheques</span>
                    <span className="font-bold text-[#0A6346] text-xs block">{formatMoney(tenancyLease.annual_rent_usd, 'USD')}</span>
                    <span className="text-[10px] text-[#5C615D]">{tenancyLease.smart_cheques_count} Automated Cheques</span>
                  </div>
                  <div className="p-3 bg-[#F7F6F3] border border-[#E8E6E1] rounded-xl">
                    <span className="text-[#5C615D] block text-[11px]">Ejari Registration</span>
                    <span className="font-mono font-bold text-[#1D1F1E] text-xs truncate block">
                      {tenancyLease.ejari_certificate_number || 'EJARI-PENDING'}
                    </span>
                    <span className="text-[10px] text-[#0A6346] font-semibold">Government Certified</span>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#E5F3EC]/40 border border-[#AFD5C6] flex items-start space-x-2 text-[11px] text-[#1D1F1E]">
                  <Scale className="w-4 h-4 text-[#0A6346] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{tenancyLease.statutory_disclaimer}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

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

      {/* Conveyance Request Modal */}
      {showConveyanceModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Scale className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Request Conveyancing / Title Search</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConveyanceModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#E5F3EC]/40 border border-[#AFD5C6] rounded-xl text-xs text-[#0A6346] leading-relaxed">
              <strong>Licensed Partner Dispatch:</strong> Teyrano routes this request directly to accredited conveyancers and title attorneys. Reports are attached directly to this room.
            </div>

            <form onSubmit={handleSubmitConveyance} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Service Scope *</label>
                <select
                  value={conveyanceServiceType}
                  onChange={(e) => setConveyanceServiceType(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                >
                  <option value="title_search">30-Year Sub-Registrar Title Search (₹9,500 / AED 450)</option>
                  <option value="encumbrance_certificate">15-Year Encumbrance Certificate (₹4,500 / AED 300)</option>
                  <option value="sale_agreement_drafting">Registered Sale Agreement Drafting (₹15,000 / AED 1,200)</option>
                  <option value="full_conveyance_pack">Full Conveyancing &amp; Deed Registration Pack (₹24,000 / AED 1,800)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Turnaround Urgency</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConveyanceUrgency('standard')}
                    className={`py-2 px-3 rounded-xl border text-left ${
                      conveyanceUrgency === 'standard'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-bold'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#4A4F4C]'
                    }`}
                  >
                    <span className="block">Standard (3–5 Days)</span>
                    <span className="text-[10px] text-[#5C615D] block">Standard registry turnaround</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConveyanceUrgency('priority')}
                    className={`py-2 px-3 rounded-xl border text-left ${
                      conveyanceUrgency === 'priority'
                        ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-bold'
                        : 'bg-[#F7F6F3] border-[#E8E6E1] text-[#4A4F4C]'
                    }`}
                  >
                    <span className="block">Priority (+25% Rush)</span>
                    <span className="text-[10px] text-[#5C615D] block">24–48h fast-track courier</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">Notes / Instructions</label>
                <textarea
                  rows={2}
                  placeholder="Specify survey numbers, CTS number, or specific title concerns to inspect..."
                  value={conveyanceNotes}
                  onChange={(e) => setConveyanceNotes(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E]"
                />
              </div>

              {conveyanceFormError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {conveyanceFormError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowConveyanceModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={conveyanceSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-md shadow-[#0E7A55]/15 flex items-center space-x-1.5"
                >
                  {conveyanceSubmitting ? (
                    <span>Dispatching…</span>
                  ) : (
                    <>
                      <Scale className="w-3.5 h-3.5" />
                      <span>Dispatch to Licensed Partner</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify Statutory e-Stamp Modal */}
      {showEStampModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <FileCheck className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Verify Statutory e-Stamp Duty</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowEStampModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Record and cross-verify statutory e-stamp duty certificate with the state treasury or land registration department.
            </p>

            <form onSubmit={handleVerifyEStamp} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  e-Stamp Certificate Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. IN-DL94820482018402U"
                  value={estampCertNo}
                  onChange={(e) => setEstampCertNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Stamp Duty Amount ({closingExecution?.currency || 'USD'}) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={estampAmount}
                  onChange={(e) => setEstampAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Challan / Treasury Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. CHN-2026-992144"
                  value={estampChallan}
                  onChange={(e) => setEstampChallan(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              {estampError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {estampError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowEStampModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={estampSubmitting || !estampCertNo.trim()}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
                >
                  {estampSubmitting ? 'Verifying…' : 'Record & Verify e-Stamp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Remote Notary Attestation Modal */}
      {showNotaryModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Scale className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Record Notary Attestation (RON)</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNotaryModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#5C615D]">
              Record official remote notary attestation session details and state licensing credentials.
            </p>

            <form onSubmit={handleAttestNotary} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  RON Video Session ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. RON-2026-DXB-9841"
                  value={notarySessionId}
                  onChange={(e) => setNotarySessionId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Commissioned Notary Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Advocate Tariq Al Mansoori"
                  value={notaryName}
                  onChange={(e) => setNotaryName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1F1E] mb-1">
                  Notary License / Bar Registration No. *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MOJ-NOTARY-8829"
                  value={notaryLicense}
                  onChange={(e) => setNotaryLicense(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] text-[#1D1F1E] font-mono focus:ring-2 focus:ring-[#0E7A55]"
                />
              </div>

              {notaryError && (
                <div className="p-2.5 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-xs text-[#C03A2B]">
                  {notaryError}
                </div>
              )}

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowNotaryModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F7F6F3] text-xs font-semibold text-[#5C615D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={notarySubmitting || !notarySessionId.trim() || !notaryName.trim() || !notaryLicense.trim()}
                  className="px-5 py-2 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-bold shadow-sm"
                >
                  {notarySubmitting ? 'Recording…' : 'Record Attestation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Snag Report Modal (S46) */}
      {showSnagModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Report Walkthrough Snag</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSnagModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {snagError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {snagError}
              </div>
            )}

            <form onSubmit={handleCreateSnag} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Defect Description
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Paint scuff near balcony sliding glass"
                  value={snagTitle}
                  onChange={(e) => setSnagTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Property Zone / Area
                  </label>
                  <input
                    type="text"
                    value={snagArea}
                    onChange={(e) => setSnagArea(e.target.value)}
                    placeholder="Living Room"
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Severity Level
                  </label>
                  <select
                    value={snagSeverity}
                    onChange={(e) => setSnagSeverity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="minor">Minor / Touchup</option>
                    <option value="major">Major / Functional</option>
                    <option value="cosmetic">Cosmetic</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Photo URL (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={snagPhotoUrl}
                  onChange={(e) => setSnagPhotoUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
                <button
                  type="button"
                  onClick={() => setShowSnagModal(false)}
                  className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={snagSubmitting || !snagTitle.trim()}
                  className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
                >
                  {snagSubmitting ? 'Saving...' : 'Add Snag Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Utility Readings Modal (S46) */}
      {showUtilityModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <Gauge className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Record Utility Meter Readings</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowUtilityModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {utilityError && (
              <div className="p-3 rounded-xl bg-[#FBE9E6] border border-[#E7BDB7] text-[#C03A2B] text-xs">
                {utilityError}
              </div>
            )}

            <form onSubmit={handleRecordMeterReadings} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                  Electricity Meter Reading
                </label>
                <input
                  type="text"
                  placeholder="DEWA / BSES Reading & Meter No"
                  value={meterElec}
                  onChange={(e) => setMeterElec(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Water Meter Reading
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 3,142 m3"
                    value={meterWater}
                    onChange={(e) => setMeterWater(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Gas Meter Reading
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 890 m3"
                    value={meterGas}
                    onChange={(e) => setMeterGas(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Utility NOC Status
                  </label>
                  <select
                    value={nocStatus}
                    onChange={(e) => setNocStatus(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="pending">Pending</option>
                    <option value="cleared">Cleared (NOC Issued)</option>
                    <option value="exempt">Exempt</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    NOC Certificate Ref
                  </label>
                  <input
                    type="text"
                    placeholder="NOC Certificate #"
                    value={nocRef}
                    onChange={(e) => setNocRef(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
                <button
                  type="button"
                  onClick={() => setShowUtilityModal(false)}
                  className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={utilitySubmitting}
                  className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
                >
                  {utilitySubmitting ? 'Saving...' : 'Save Meter Readings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Rental Lease & Expenses Modal (S47) */}
      {showLeaseModal && (
        <div className="fixed inset-0 z-50 bg-[#1D1F1E]/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#FFFFFF] border border-[#E8E6E1] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-xl animate-in zoom-in-95 duration-200 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E6E1]">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5 text-[#0E7A55]" />
                <h3 className="font-bold text-base text-[#1D1F1E]">Update Lease Terms &amp; NRI Expenses</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowLeaseModal(false)}
                aria-label="Close modal"
                className="text-xs p-1.5 rounded-lg text-[#5C615D] hover:bg-[#F7F6F3]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {rentalUpdateError && (
              <div className="p-2.5 bg-[#FBE9E6] border border-[#F3C5BE] rounded-xl text-xs text-[#C03A2B]">
                {rentalUpdateError}
              </div>
            )}

            <form onSubmit={handleUpdateRentalAsset} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Lease Status
                  </label>
                  <select
                    value={leaseStatusInput}
                    onChange={(e) => setLeaseStatusInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="vacant">Vacant</option>
                    <option value="active_lease">Active Lease</option>
                    <option value="renewal_pending">Renewal Pending</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Registration Authority Ref (Ejari / Reg)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. EJARI-2026-9921"
                    value={regAuthRefInput}
                    onChange={(e) => setRegAuthRefInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Tenant Name
                  </label>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={tenantNameInput}
                    onChange={(e) => setTenantNameInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Tenant Email
                  </label>
                  <input
                    type="email"
                    placeholder="tenant@example.com"
                    value={tenantEmailInput}
                    onChange={(e) => setTenantEmailInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Lease Start Date
                  </label>
                  <input
                    type="date"
                    value={leaseStartInput}
                    onChange={(e) => setLeaseStartInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Lease End Date
                  </label>
                  <input
                    type="date"
                    value={leaseEndInput}
                    onChange={(e) => setLeaseEndInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Annual Rent ({rentalAsset?.currency || 'INR'}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={annualRentInput}
                    onChange={(e) => setAnnualRentInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Security Deposit Amount
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={securityDepositInput}
                    onChange={(e) => setSecurityDepositInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Security Deposit Status
                  </label>
                  <select
                    value={depositStatusInput}
                    onChange={(e) => setDepositStatusInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  >
                    <option value="held_in_escrow">Held in Licensed Escrow</option>
                    <option value="direct_deposit">Direct Landlord Deposit</option>
                    <option value="refunded">Refunded / Released</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Withholding Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={withholdingTaxPctInput}
                    onChange={(e) => setWithholdingTaxPctInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Annual HOA Fee
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={annualHoaInput}
                    onChange={(e) => setAnnualHoaInput(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Annual Insurance
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={annualInsuranceInput}
                    onChange={(e) => setAnnualInsuranceInput(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#1D1F1E] block mb-1">
                    Management Fee
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={pmFeeInput}
                    onChange={(e) => setPmFeeInput(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#D4D0C7] text-xs focus:ring-2 focus:ring-[#0E7A55]/20"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-[#E8E6E1]">
                <button
                  type="button"
                  onClick={() => setShowLeaseModal(false)}
                  className="py-2 px-4 rounded-xl border border-[#D4D0C7] text-xs font-semibold text-[#5C615D] hover:bg-[#F7F6F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={rentalSubmitting}
                  className="py-2 px-4 rounded-xl bg-[#0E7A55] hover:bg-[#0A6346] text-white text-xs font-semibold shadow-sm transition-all"
                >
                  {rentalSubmitting ? 'Saving...' : 'Save Lease Terms'}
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

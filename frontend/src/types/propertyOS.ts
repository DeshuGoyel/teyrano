/**
 * AURELIA — Autonomous AI Real Estate OS & Global CRM
 * Complete TypeScript Type Contracts covering all 15 Blueprint Modules + Deep Research Frameworks
 */

export type AureliaRole =
  | 'buyer'
  | 'seller'
  | 'agent'
  | 'builder'
  | 'lawyer'
  | 'lender'
  | 'investor';

export type GlobalHub = 'all' | 'india' | 'uae' | 'uk' | 'usa' | 'singapore';

export type CurrencyCode = 'INR' | 'AED' | 'GBP' | 'USD' | 'SGD';

export type AreaUnit = 'sqft' | 'sqm';

export type EvidenceTier =
  | 'level1_self_declared'
  | 'level2_doc_uploaded'
  | 'level3_source_checked'
  | 'level4_professional_reviewed'
  | 'level5_exception';

export type ListingHealthTier = 'underpriced' | 'fair_price' | 'overpriced';

export interface PropertyPassportRecord {
  id: string;
  propertyId: string;
  field: string;
  evidenceTier: EvidenceTier;
  sourceName: string;
  sourceDate: string;
  retrievedAt: string;
  reviewer?: string;
  confidence: 'high' | 'medium' | 'low';
  limitations?: string;
  status: 'verified' | 'clear' | 'flagged' | 'pending';
}

export interface AureliaProperty {
  id: string;
  title: string;
  tagline: string;
  locality: string;
  city: string;
  stateOrEmirate: string;
  country: string;
  hub: GlobalHub;
  priceRaw: number;
  currency: CurrencyCode;
  priceFormatted: string;
  pricePerSqft: number;
  propertyType:
    | 'apartment'
    | 'penthouse'
    | 'villa'
    | 'commercial_office'
    | 'plot'
    | 'industrial';
  bedrooms: number;
  bathrooms: number;
  carpetAreaSqft: number;
  builtUpAreaSqft: number;
  superAreaSqft: number;
  floor: number;
  totalFloors: number;
  facing: string; // East, North-East, North, Full Sea View
  buildingAgeYears: number;
  furnishing: 'unfurnished' | 'semi-furnished' | 'fully-furnished';
  parking: {
    covered: number;
    open: number;
    type: 'Basement' | 'Stilt' | 'Covered' | 'Stack';
    evReady: boolean;
    slotDimensions: string;
  };
  trustScore: number;
  healthStatus: ListingHealthTier;
  primaryImage: string;
  gallery: string[];
  virtualTour3dUrl?: string;
  reraId?: string;
  ocCcStatus: 'Occupancy Certificate Granted' | 'Pending' | 'Exempt';
  societyDuesStatus: 'Clear (₹0 Pending)' | 'Pending Verification';
  sachWalaGhar: {
    waterRating: number;
    powerRating: number;
    networkRating: number;
    noiseDecibels: string;
    actualCommuteMins: number;
    brokerClaimMins: number;
  };
  evidenceLedger: PropertyPassportRecord[];
}

export interface AllInCostBreakdown {
  propertyPrice: number;
  currency: CurrencyCode;
  stampDuty: number;
  stampDutyRatePct: number;
  registrationFee: number;
  legalDueDiligence: number;
  societyTransferCharges: number;
  loanProcessingCharges: number;
  brokerageCommission: number;
  estimatedInteriors: number;
  totalNetOutflow: number;
  breakdownNotes: string[];
}

export interface CRMLeadItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  propertyOfInterest: string;
  budgetFormatted: string;
  stage: 'new' | 'contacted' | 'visit_scheduled' | 'visit_done' | 'negotiation' | 'won' | 'lost';
  aiScore: number;
  isHot: boolean;
  source: 'ai_voice' | 'website' | 'whatsapp' | 'co_broke' | 'walk_in';
  lastActivity: string;
  likelihoodToMoveFactors?: string[];
  coBrokePartner?: string;
  coBrokeSplitPct?: number;
}

export interface DealRoomMilestone {
  id: string;
  title: string;
  stage: 'offer' | 'escrow' | 'legal_audit' | 'financing' | 'registry' | 'closing';
  status: 'completed' | 'in_progress' | 'pending' | 'blocked';
  targetDate: string;
  completedAt?: string;
  completedBy?: string;
  responsibleRole: AureliaRole;
  notes?: string;
}

export interface DealRoomDocument {
  id: string;
  title: string;
  type: 'sale_deed' | 'ec_30yr' | 'oc_certificate' | 'society_noc' | 'bank_sanction' | 'tax_receipt';
  fileSize: string;
  status: 'verified' | 'e_signed' | 'under_review' | 'pending_signature';
  isConfidential: boolean;
  uploadedAt: string;
  signedBy?: string[];
}

export interface DealRoomInstance {
  id: string;
  dealNumber: string;
  property: AureliaProperty;
  agreedPrice: number;
  currency: CurrencyCode;
  currentStage: 'offer' | 'escrow' | 'legal_audit' | 'financing' | 'registry' | 'closing';
  escrowStatus: {
    partnerName: string;
    targetAmount: number;
    fundedAmount: number;
    fundedPct: number;
    status: 'pending_deposit' | 'funded_stage_gated' | 'released_post_registry';
  };
  buyer: { name: string; email: string; phone: string };
  seller: { name: string; email: string; phone: string };
  agent: { name: string; agency: string; reraNumber: string };
  lawyer: { name: string; barId: string };
  lender: { bankName: string; officerName: string; loanAmount: number };
  milestones: DealRoomMilestone[];
  documents: DealRoomDocument[];
}

export interface MonetizationMetrics {
  agentSubscriptionsMonthly: number;
  leadCreditsPurchased: number;
  escrowCoordinationVolume: number;
  dsaMortgagePayouts: number;
  legalAuditPackages: number;
  nriConciergeRetainers: number;
  totalMonthlyRevenue: number;
  annualRunRateARR: number;
  projectedProfitMargin: number;
}

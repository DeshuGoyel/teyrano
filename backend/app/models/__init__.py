from app.models.listing_requests import ViewingAgreement, ListingIssueReport
from app.models.models import (
    User,
    Workspace,
    Membership,
    Document,
    Chunk,
    Transcript,
    ChatSession,
    Message,
    Citation,
    Task,
    Report,
    Memory,
    Job,
    AuditLog,
    Integration,
    RoleEnum,
    DocumentStatus,
    JobStatus,
    TaskStatus,
)

from app.models.property import (
    Country,
    Region,
    Property,
    PropertyMedia,
    Listing,
    SavedListing,
    BuyerCollection,
    PropertyBrief,
    ViewingRequest,
    ListingReport,
    PropertyDocument,
    VerificationEvent,
    ResidentReview,
    PropertyType,
    ListingType,
    ListingStatus,
    VerificationLevel,
    MediaType,
)

from app.models.crm import (
    Contact,
    Pipeline,
    PipelineStage,
    Lead,
    LeadActivity,
    SiteVisit,
    Campaign,
    CommunicationLog,
    LeadStatus,
    LeadSource,
    ActivityType,
    CampaignType,
    PipelineType,
)

from app.models.deal import (
    Offer,
    DealRoom,
    DealParticipant,
    DealMilestone,
    DealEscrowMilestone,
    DealDocument,
    DealMessage,
    DealStage,
    OfferStatus,
    MilestoneStatus,
    EscrowMilestoneKey,
)

from app.models.agent_profile import (
    AgentProfile,
    AgentReview,
    AgentApplication,
    AgentApplicationStatus,
    Mandate,
    CoBrokeAgreement,
    AIConversation,
    AIConversationMessage,
    AgentSubscription,
    AgentAction,
    AgentTier,
    MandateStatus,
    ConversationMode,
    AgentActionStatus,
)

from app.models.escrow import (
    EscrowHold,
    EscrowStatus,
)

from app.models.conveyancing import (
    ConveyanceRequest,
)

from app.models.verification import (
    VerificationRecord,
)

from app.models.wallet import (
    Wallet,
    WalletTransaction,
    WalletTransactionKind,
)

from app.models.privacy import (
    DeletionRequest,
    ExportJob,
    DeletionRequestStatus,
    ExportJobStatus,
)

from app.models.listing_import import (
    ListingImport,
    ImportSourceType,
)

from app.models.oauth import OAuthIdentity, OAuthLoginTransaction
from app.models.tax_rules import TaxRule

__all__ = [
    "TaxRule",
    # Core
    "User",
    "Workspace",
    "Membership",
    "Document",
    "Chunk",
    "Transcript",
    "ChatSession",
    "Message",
    "Citation",
    "Task",
    "Report",
    "Memory",
    "Job",
    "AuditLog",
    "Integration",
    "RoleEnum",
    "DocumentStatus",
    "JobStatus",
    "TaskStatus",
    # Property & Listing
    "Country",
    "Region",
    "Property",
    "PropertyMedia",
    "Listing",
    "SavedListing",
    "PropertyDocument",
    "VerificationEvent",
    "ResidentReview",
    "PropertyType",
    "ListingType",
    "ListingStatus",
    "VerificationLevel",
    "MediaType",
    # CRM
    "Contact",
    "Pipeline",
    "PipelineStage",
    "Lead",
    "LeadActivity",
    "SiteVisit",
    "Campaign",
    "CommunicationLog",
    "LeadStatus",
    "LeadSource",
    "ActivityType",
    "CampaignType",
    "PipelineType",
    # Deal Room
    "Offer",
    "DealRoom",
    "DealParticipant",
    "DealMilestone",
    "DealDocument",
    "DealMessage",
    "DealStage",
    "OfferStatus",
    "MilestoneStatus",
    # Agent & AI
    "AgentProfile",
    "AgentReview",
    "AgentApplication",
    "AgentApplicationStatus",
    "Mandate",
    "CoBrokeAgreement",
    "AIConversation",
    "AIConversationMessage",
    "AgentSubscription",
    "AgentAction",
    "AgentTier",
    "MandateStatus",
    "ConversationMode",
    "AgentActionStatus",
    # Escrow / Payments
    "EscrowHold",
    "EscrowStatus",
    # Evidence vault
    "VerificationRecord",
    "ConveyanceRequest",
    # Wallet / monetization credits
    "Wallet",
    "WalletTransaction",
    "WalletTransactionKind",
    # Privacy lifecycle (S21)
    "DeletionRequest",
    "ExportJob",
    "DeletionRequestStatus",
    "ExportJobStatus",
    # Consent-only listing intake (S25)
    "ListingImport",
    "ImportSourceType",
    "OAuthIdentity",
    "OAuthLoginTransaction",
    # Closing Signatures & Notary (S45)
    "ClosingDeedExecution",
    "ClosingDeedSigner",
    # Possession Handover (S46)
    "PossessionHandover",
    "PossessionSnagItem",
    # Post-Closing Rental Asset Management & Yield Desk (S47)
    "RentalAssetRecord",
    # Capital Gains Tax & Repatriation Desk (S48)
    "RepatriationDeskRecord",
    # Estate Succession & Will Registration Desk (S49)
    "EstateSuccessionRecord",
    # Digital Property Passport & Master Transaction Dossier (S50)
    "PropertyPassportRecord",
    # Tax Treaty (DTAA) & Foreign Tax Credit Optimizer (S51)
    "DTAAReliefRecord",
    # Escrow Milestone Split & Partner Disbursals (S54)
    "EscrowMilestoneSplitRecord",
    "EscrowDisbursalItem",
    # Automated Digital PoA Video KYC (S55)
    "PoAVideoKYCRecord",
    # Post-Possession Utility & Municipality Tax Desk (S56)
    "PropertyUtilityAccountRecord",
    "UtilityBillItemRecord",
    # AI Title Encumbrance Anomaly Detector (S57)
    "TitleEncumbranceAnomalyReport",
    # Currency Forward Rate Lock Advisory Desk (S58)
    "CurrencyForwardRateLockRecord",
    # Digital Tenancy Registration Desk (S59)
    "DigitalTenancyRegistrationRecord",
    # Cross-Border Mortgage Eligibility Desk (S60)
    "MortgagePreApprovalRecord",
    # Handover Snagging Audit Desk (S61)
    "HandoverSnaggingReport",
    # Municipal Property Tax & Form 15CA/CB Filing Desk (S62)
    "MunicipalTaxFilingRecord",
    # Comprehensive Cross-Border Home & Title Insurance Protection Desk (S63)
    "PropertyInsurancePolicyRecord",
    # Holiday Home & Short-Term Tourism Permit Desk (S69)
    "TourismPermitRecord",
    # Cross-Border Mortgage Refinancing & Equity Release Desk (S70)
    "MortgageRefinancingRecord",
    # Expat / NRI Golden Visa & Real Estate Residency Qualification Desk (S64)
    "GoldenVisaQualificationRecord",
    # Multi-Currency HOA Maintenance & Community Sinking Fund Auto-Pay Desk (S65)
    "CommunityHOAMaintenanceRecord",
    # Cross-Border Power of Attorney (PoA) & Embassy Attestation Desk (S66)
    "CrossBorderPoARecord",
    # Expat Off-Plan Milestone Construction Tracker & Oqood / Escrow Inspection Desk (S67)
    "OffPlanConstructionMilestoneRecord",
    # Cross-Border Seller Capital Gains & Repatriation Clearance Desk (S68)
    "SellerRepatriationClearanceRecord",
    # Cross-Border Inheritance & Succession Will Desk (S72)
    "SuccessionWillRecord",
    # Tenant Management & Smart Rent Ledger Desk (S73)
    "TenancyLeaseRecord",
    # Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk (S74)
    "TaxResidencyRecord",
    # Developer Resale NOC & Clearance Desk (S71)
    "ResaleNocRecord",
    # Overseas PoA Revocation & Registry Cancellation Desk (S75)
    "PoaRevocationRecord",
    # Cross-Border Joint Ownership Partition Desk (S76)
    "OwnershipPartitionRecord",
]

from app.models.closing_signatures import ClosingDeedExecution, ClosingDeedSigner
from app.models.possession_handover import PossessionHandover, PossessionSnagItem
from app.models.asset_management import RentalAssetRecord
from app.models.repatriation import RepatriationDeskRecord
from app.models.succession import EstateSuccessionRecord
from app.models.passport import PropertyPassportRecord
from app.models.dtaa import DTAAReliefRecord
from app.models.escrow_split import EscrowMilestoneSplitRecord, EscrowDisbursalItem
from app.models.poa_video_kyc import PoAVideoKYCRecord
from app.models.utility_billing import PropertyUtilityAccountRecord, UtilityBillItemRecord
from app.models.title_anomaly import TitleEncumbranceAnomalyReport
from app.models.currency_hedging import CurrencyForwardRateLockRecord
from app.models.tenancy_registration import DigitalTenancyRegistrationRecord
from app.models.mortgage_preapproval import MortgagePreApprovalRecord
from app.models.handover_snagging import HandoverSnaggingReport
from app.models.municipal_tax import MunicipalTaxFilingRecord
from app.models.property_insurance import PropertyInsurancePolicyRecord
from app.models.golden_visa import GoldenVisaQualificationRecord
from app.models.hoa_maintenance import CommunityHOAMaintenanceRecord
from app.models.cross_border_poa import CrossBorderPoARecord
from app.models.offplan_construction import OffPlanConstructionMilestoneRecord
from app.models.seller_repatriation import SellerRepatriationClearanceRecord
from app.models.succession_will import SuccessionWillRecord
from app.models.tenancy_lease import TenancyLeaseRecord
from app.models.tax_residency import TaxResidencyRecord
from app.models.owner_intake import OwnerIntake
from app.models.notifications import AppNotification
from app.models.tourism_permit import TourismPermitRecord
from app.models.mortgage_refinancing import MortgageRefinancingRecord
from app.models.resale_noc import ResaleNocRecord
from app.models.poa_revocation import PoaRevocationRecord
from app.models.ownership_partition import OwnershipPartitionRecord
from app.models.refinance_repatriation import RefinanceRepatriationRecord
from app.models.project_liquidation import ProjectLiquidationRecord
from app.models.commercial_vat import CommercialVatRecord
from app.models.leasehold_conversion import LeaseholdConversionRecord
from app.models.golden_visa_clearance import GoldenVisaClearanceRecord
from app.models.remote_poa import RemotePoARecord
from app.models.fractional_trust import FractionalTrustRecord
from app.models.defect_warranty import DefectWarrantyRecord
from app.models.rental_tax_remittance import RentalTaxRemittanceRecord
from app.models.dual_citizen_probate import DualCitizenProbateRecord
from app.models.delayed_handover_compensation import DelayedHandoverCompensationRecord
from app.models.family_office_governance import FamilyOfficeGovernanceRecord
from app.models.title_insurance_indemnity import TitleInsuranceIndemnityRecord
from app.models.distressed_liquidation_auction import DistressedLiquidationAuctionRecord
from app.models.escrow_fx_spot_fixing import EscrowFxSpotFixingRecord

"""Pydantic schemas for 15-year Chain-of-Title and Encumbrance Lineage (Slice S40)."""
from typing import List, Optional
from pydantic import BaseModel, Field


class TitleChainNode(BaseModel):
    node_id: str = Field(..., description="Unique node identifier")
    sequence_order: int = Field(..., description="Chronological sequence order from oldest to newest (1..N)")
    year: int = Field(..., description="Registration or allotment year")
    registration_date: str = Field(..., description="ISO or formatted registration date")
    deed_type: str = Field(..., description="Allotment Letter | Sale Deed | Conveyance Deed | Gift Deed | Title Deed")
    grantor_anonymized: str = Field(..., description="Transferring party (privacy-anonymized)")
    grantee_anonymized: str = Field(..., description="Acquiring party (privacy-anonymized)")
    document_reference: str = Field(..., description="Official sub-registrar document or title deed volume reference")
    sub_registrar_office: str = Field(..., description="Jurisdictional land registry office")
    is_encumbered: bool = Field(default=False, description="Whether this transfer had an active lien attached at registration")
    verification_status: str = Field(
        default="verified",
        description="verified | discrepancy | unverified",
    )
    notes: Optional[str] = Field(default=None, description="Paralegal verification notes on stamp duty & consideration")


class EncumbranceRecord(BaseModel):
    record_id: str = Field(..., description="Unique encumbrance record identifier")
    financial_institution: str = Field(..., description="Name of lending institution or charge holder")
    charge_nature: str = Field(..., description="Nature of encumbrance (e.g. Equitable Mortgage, Hypothecation)")
    registered_year: int = Field(..., description="Year the mortgage was recorded in land registry")
    amount: Optional[float] = Field(default=None, description="Principal charge amount")
    currency: str = Field(default="INR", description="Currency of charge")
    satisfaction_status: str = Field(
        ...,
        description="discharged_noc | active_charge | nil_encumbrance",
    )
    satisfaction_date: Optional[str] = Field(default=None, description="Date bank NOC / satisfaction deed registered")
    noc_document_ref: Optional[str] = Field(default=None, description="Reference number of bank deed of release / NOC")


class StatutoryClearance(BaseModel):
    property_tax_status: str = Field(..., description="Current municipal tax status (e.g. Paid up to date)")
    tax_receipt_ref: Optional[str] = Field(default=None, description="Municipal tax receipt reference")
    society_noc_status: str = Field(..., description="Housing society / RWA / HOA transfer NOC status")
    utility_dues_status: str = Field(..., description="Electricity and water bill dues status")
    last_verified_date: str = Field(..., description="Date of latest statutory due diligence check")


class TitleChainResponse(BaseModel):
    property_id: str = Field(..., description="Property UUID")
    property_title: Optional[str] = Field(default=None, description="Property title / unit reference")
    city: str = Field(..., description="City of property")
    search_period_years: int = Field(default=15, description="Search window in years (e.g. 15 years)")
    chain_continuity_verified: bool = Field(..., description="True if grantor-grantee lineage is completely unbroken")
    verdict: str = Field(
        ...,
        description="clear_and_marketable | conditional_pending_noc | defect_detected",
    )
    verdict_headline: str = Field(..., description="Human-readable summary verdict")
    nodes: List[TitleChainNode] = Field(default_factory=list, description="Ordered chronological ownership deed nodes")
    encumbrances: List[EncumbranceRecord] = Field(default_factory=list, description="Recorded mortgage & lien charges")
    statutory_clearance: StatutoryClearance = Field(..., description="Taxes and society dues status")
    provenance_note: str = Field(..., description="Data provenance and statutory disclaimer")
    is_sample: bool = Field(default=False, description="True if derived for demonstration sample property")

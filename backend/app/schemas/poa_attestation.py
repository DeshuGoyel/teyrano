"""Pydantic schemas for Remote Special Power of Attorney (PoA) and Embassy Attestation Tracker.

Provides structured data contracts for cross-border NRI / overseas buyer
legal representation workflows, milestone tracking, consular legalization rules,
and statutory adjudication covenants under applicable Stamp Acts.
"""

from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class PoAWorkflowStage(str, Enum):
    DRAFTING = "drafting"
    NOTARIZATION = "notarization"
    CONSULATE_ATTESTATION = "consulate_attestation"
    COURIER_DISPATCH = "courier_dispatch"
    ADJUDICATION_STAMPING = "adjudication_stamping"
    COMPLETED = "completed"


class PoAMilestoneStatus(str, Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    SUBMITTED = "submitted"
    VERIFIED = "verified"
    REJECTED = "rejected"


class PoAPartyInfo(BaseModel):
    full_name: str = Field(..., description="Full legal name as printed on passport")
    passport_or_id_number: str = Field(..., description="Masked passport or national ID number")
    nationality: str = Field(..., description="Country of citizenship")
    residence_address: str = Field(..., description="Current foreign or domestic residential address")
    email: str = Field(..., description="Contact email address")
    phone_masked: str = Field(..., description="Masked contact phone number")


class PoADraftRequest(BaseModel):
    grantor: PoAPartyInfo
    attorney: PoAPartyInfo
    property_title: str
    property_city: str
    property_country: str = "IN"
    property_legal_description: str = Field(
        ...,
        description="Survey number, flat/unit number, building, sub-registrar jurisdiction"
    )
    overseas_jurisdiction: str = Field(
        ...,
        description="Country where grantor resides (e.g., AE, GB, US, SG, CA)"
    )
    overseas_city: str = Field(
        ...,
        description="City where overseas notarization/attestation will occur"
    )
    target_registry_office: str = Field(
        ...,
        description="Sub-Registrar or Registration Authority in destination city"
    )
    powers_granted: List[str] = Field(
        default_factory=lambda: [
            "EXECUTE_SALE_AGREEMENT",
            "SUBMIT_REGISTRATION",
            "OBTAIN_POSSESSION",
            "PAY_STAMP_DUTY",
        ],
        description="Specific powers granted to attorney-in-fact"
    )


class PoADraftResponse(BaseModel):
    draft_id: str
    title: str
    deed_text: str
    negative_covenants: List[str] = Field(
        ...,
        description="Mandatory restrictive covenants preventing financial misuse or unintended authority"
    )
    statutory_compliance_checklist: List[str]
    provenance_note: str = "Procedural Guide — Statutory execution requires stamping and consular presence."


class AttestationMilestone(BaseModel):
    stage: PoAWorkflowStage
    step_number: int
    title: str
    description: str
    status: PoAMilestoneStatus = PoAMilestoneStatus.PENDING
    statutory_office: str
    statutory_fee_estimate: Optional[str] = None
    estimated_days: int
    reference_number: Optional[str] = None
    completed_at: Optional[str] = None
    requirements: List[str] = Field(default_factory=list)


class PoAWorkflowCreate(BaseModel):
    property_title: str
    property_city: str
    property_country: str = "IN"
    grantor_name: str
    grantor_country: str
    attorney_name: str
    target_registry_office: str


class PoAWorkflow(BaseModel):
    id: str
    reference_code: str
    property_title: str
    property_city: str
    property_country: str
    grantor_name: str
    grantor_country: str
    attorney_name: str
    target_registry_office: str
    current_stage: PoAWorkflowStage
    created_at: str
    updated_at: str
    milestones: List[AttestationMilestone]
    provenance_label: str = "Estimate / Procedural Guide — verify with local consulate before submitting"


class UpdateMilestoneRequest(BaseModel):
    stage: PoAWorkflowStage
    status: PoAMilestoneStatus
    reference_number: Optional[str] = None
    notes: Optional[str] = None


class JurisdictionRuleInfo(BaseModel):
    country_code: str
    country_name: str
    consulate_name: str
    notary_requirement: str
    apostille_or_embassy: str
    hague_apostille_eligible: bool
    adjudication_rule: str
    estimated_timeline_weeks: str
    statutory_authority_link_label: str

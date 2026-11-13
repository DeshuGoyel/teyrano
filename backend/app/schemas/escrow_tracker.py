"""Schemas for the Licensed Escrow Milestone Tracker (S09).

Non-custodial milestone tracking under Hard Rule #1:
Teyrano is a technology platform and NEVER holds customer funds.
Escrow is managed solely by licensed partners; this surface presents
partner-attested statuses and audit provenance only.
"""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field


class EscrowMilestoneItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    milestone_key: str
    title: str
    description: Optional[str] = None
    status: str = Field(..., description="pending, in_progress, completed, blocked")
    partner_name: Optional[str] = None
    partner_license: Optional[str] = None
    partner_reference: Optional[str] = None
    attested_by_role: Optional[str] = None
    completed_at: Optional[datetime] = None
    completed_by_user_id: Optional[str] = None
    order_index: int


class EscrowTrackerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    deal_room_id: str
    listing_id: str
    agreed_price: float
    currency: str
    earnest_money_amount: Optional[float] = None
    earnest_money_status: Optional[str] = None
    escrow_partner: Optional[str] = None
    escrow_license: Optional[str] = None
    escrow_reference: Optional[str] = None
    custody_disclaimer: str = Field(
        default="Teyrano is a technology platform, NOT a broker. It NEVER holds customer funds. Escrow is managed solely by licensed partners.",
        description="Statutory non-custodial disclosure required under Hard Rule #1.",
    )
    current_milestone_key: Optional[str] = None
    completed_count: int
    total_count: int
    milestones: List[EscrowMilestoneItem] = Field(default_factory=list)


class EscrowAttestRequest(BaseModel):
    milestone_key: str = Field(
        ...,
        description="One of: deposit_initiated, partner_kyc_approved, funds_in_partner_vault, title_transfer_executed, disbursed",
    )
    status: str = Field(
        default="completed",
        description="Target status: in_progress, completed, blocked",
    )
    partner_reference: Optional[str] = Field(
        default=None,
        description="Partner reference or bank transaction ID",
    )
    notes: Optional[str] = Field(
        default=None,
        description="Attestation notes or verification comments",
    )

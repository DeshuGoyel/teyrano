"""Schemas for the workspace-scoped transaction milestone record.

This record-only surface is not connected to a payment gateway, escrow provider,
or government registry, and does not independently verify user-entered statements.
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
    partner_name: Optional[str] = Field(default=None, description="User-entered partner name; not verified by Teyrano.")
    partner_license: Optional[str] = Field(default=None, description="No provider licence is verified or inferred.")
    partner_reference: Optional[str] = Field(default=None, description="Optional user-entered reference; not checked with a provider.")
    attested_by_role: Optional[str] = Field(default=None, description="Role of the user who recorded the statement, not an external provider attestation.")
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
    escrow_partner: Optional[str] = Field(default=None, description="Optional name stored on the deal; not verified by Teyrano.")
    escrow_license: Optional[str] = Field(default=None, description="No provider licence is verified or inferred.")
    escrow_reference: Optional[str] = Field(default=None, description="Optional user-entered reference; not checked with a provider.")
    custody_disclaimer: str = Field(
        default=(
            "Teyrano does not hold or move customer funds. No payment gateway or escrow provider is connected. "
            "This workspace stores manually recorded milestone statements; they are not payment confirmation, "
            "proof of custody, or independent registry verification."
        ),
        description="Clarifies that these are local records, not proof of payment, custody, or registry activity.",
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
        description="Record state: in_progress, completed, or blocked; it does not confirm an external event.",
    )
    partner_reference: Optional[str] = Field(
        default=None,
        description="Optional user-entered reference; Teyrano does not verify it with a provider.",
    )
    notes: Optional[str] = Field(
        default=None,
        description="User-entered statement notes; Teyrano does not independently verify them.",
    )

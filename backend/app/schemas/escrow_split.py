"""Schemas for Multi-Currency Escrow Milestone Split & Partner Disbursals (Slice S54)."""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_ESCROW_SPLIT_DISCLAIMER = (
    "Teyrano is a technology platform, NOT a broker or escrow trustee. Teyrano NEVER touches or "
    "holds customer funds. All deposit receipts, milestone triggers, and seller proceeds are held and "
    "disbursed by licensed partner escrow trustees in accordance with statutory conveyancing rules."
)


class EscrowDisbursalItemResponse(BaseModel):
    id: str
    split_record_id: str
    milestone_code: str
    milestone_name: str
    percentage: float
    amount_fc: float
    amount_local: float
    trigger_condition: str
    status: str
    partner_transaction_ref: Optional[str] = None
    released_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EscrowMilestoneSplitResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    licensed_escrow_partner: str
    escrow_account_reference: str
    buyer_deposit_currency: str
    total_deposit_amount: float
    seller_proceeds_currency: str
    total_seller_proceeds: float
    tds_withholding_amount: float
    status: str
    notes: Optional[str] = None
    disbursal_items: List[EscrowDisbursalItemResponse] = []
    created_at: datetime
    updated_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_ESCROW_SPLIT_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class EscrowMilestoneUpdateRequest(BaseModel):
    status: Optional[str] = None  # pending, ready_for_release, released, on_hold
    partner_transaction_ref: Optional[str] = None
    notes: Optional[str] = None

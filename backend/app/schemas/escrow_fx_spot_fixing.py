from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class EscrowFxSpotFixingCreate(BaseModel):
    source_currency: Optional[str] = "INR"
    settlement_currency: Optional[str] = "AED"
    fx_counterparty_bank: Optional[str] = "Standard Chartered Cross-Border FX Desk"
    escrow_notional_source_amount: Optional[float] = Field(default=75000000.0, ge=0)
    spot_fixing_rate: Optional[float] = Field(default=22.95, gt=0)
    locked_settlement_amount: Optional[float] = Field(default=3267973.86, ge=0)
    variance_reserve_buffer_pct: Optional[float] = Field(default=1.5, ge=0, le=20)
    fx_deal_ticket_reference: Optional[str] = None
    lrs_swift_mt103_ref: Optional[str] = None
    spot_rate_locked: Optional[bool] = False
    swift_settlement_dispatched: Optional[bool] = False
    status: Optional[str] = "quote_requested"
    notes: Optional[str] = None


class EscrowFxSpotFixingUpdate(BaseModel):
    source_currency: Optional[str] = None
    settlement_currency: Optional[str] = None
    fx_counterparty_bank: Optional[str] = None
    escrow_notional_source_amount: Optional[float] = Field(default=None, ge=0)
    spot_fixing_rate: Optional[float] = Field(default=None, gt=0)
    locked_settlement_amount: Optional[float] = Field(default=None, ge=0)
    variance_reserve_buffer_pct: Optional[float] = Field(default=None, ge=0, le=20)
    fx_deal_ticket_reference: Optional[str] = None
    lrs_swift_mt103_ref: Optional[str] = None
    spot_rate_locked: Optional[bool] = None
    swift_settlement_dispatched: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class EscrowFxSpotFixingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    source_currency: str
    settlement_currency: str
    fx_counterparty_bank: str
    escrow_notional_source_amount: float
    spot_fixing_rate: float
    locked_settlement_amount: float
    variance_reserve_buffer_pct: float
    fx_deal_ticket_reference: Optional[str] = None
    lrs_swift_mt103_ref: Optional[str] = None
    spot_rate_locked: bool
    swift_settlement_dispatched: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

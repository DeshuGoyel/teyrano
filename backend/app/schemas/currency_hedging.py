"""Schemas for Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk (Slice S58)."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_CURRENCY_HEDGING_DISCLAIMER = (
    "Teyrano is a technology platform and NOT a licensed foreign exchange dealer, broker, or financial custodian. "
    "Indicative rates, forward curve margins, and rate lock quotes are provided in collaboration with licensed "
    "Authorised Dealer Category-I (AD-Cat-I) banking partners. Binding foreign exchange contracts are executed "
    "strictly between the transacting party and the designated AD-Cat-I banking partner."
)


class CurrencyForwardRateLockResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    user_id: str
    ad_bank_partner: str
    base_currency: str
    target_currency: str
    spot_fx_rate: float
    forward_fx_rate: float
    hedged_amount_base: float
    target_payout_amount: float
    tenor_days: int
    margin_bps: float
    expiry_date: str
    lock_status: str
    mandate_ref: str
    notes: Optional[str] = None
    locked_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_CURRENCY_HEDGING_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class CreateForwardRateLockRequest(BaseModel):
    base_currency: Optional[str] = "AED"
    target_currency: Optional[str] = "INR"
    hedged_amount_base: float
    tenor_days: Optional[int] = 60
    ad_bank_partner: Optional[str] = "Standard Chartered / Emirates NBD AD-Cat-I"
    notes: Optional[str] = None


class UpdateForwardRateLockRequest(BaseModel):
    lock_status: str  # rate_locked, matured, cancelled
    mandate_ref: Optional[str] = None
    notes: Optional[str] = None

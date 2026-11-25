from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class DistressedLiquidationAuctionCreate(BaseModel):
    liquidation_reason: Optional[str] = "expat_repatriation_deadline"
    auction_platform_partner: Optional[str] = "Emirates Auction & DLD Liquidation Desk"
    market_valuation_usd: Optional[float] = Field(default=900000.0, ge=0)
    distressed_reserve_price_usd: Optional[float] = Field(default=720000.0, ge=0)
    auction_window_days: Optional[int] = Field(default=14, ge=1)
    outstanding_mortgage_payoff_usd: Optional[float] = Field(default=320000.0, ge=0)
    bank_liability_noc_reference: Optional[str] = None
    sub_registrar_expedite_slot: Optional[str] = None
    bank_debt_noc_cleared: Optional[bool] = False
    auction_reserve_met: Optional[bool] = False
    status: Optional[str] = "reserve_appraisal"
    notes: Optional[str] = None


class DistressedLiquidationAuctionUpdate(BaseModel):
    liquidation_reason: Optional[str] = None
    auction_platform_partner: Optional[str] = None
    market_valuation_usd: Optional[float] = Field(default=None, ge=0)
    distressed_reserve_price_usd: Optional[float] = Field(default=None, ge=0)
    auction_window_days: Optional[int] = Field(default=None, ge=1)
    outstanding_mortgage_payoff_usd: Optional[float] = Field(default=None, ge=0)
    bank_liability_noc_reference: Optional[str] = None
    sub_registrar_expedite_slot: Optional[str] = None
    bank_debt_noc_cleared: Optional[bool] = None
    auction_reserve_met: Optional[bool] = None
    status: Optional[str] = None
    notes: Optional[str] = None


class DistressedLiquidationAuctionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    applicant_user_id: Optional[str] = None
    liquidation_reason: str
    auction_platform_partner: str
    market_valuation_usd: float
    distressed_reserve_price_usd: float
    auction_window_days: int
    outstanding_mortgage_payoff_usd: float
    bank_liability_noc_reference: Optional[str] = None
    sub_registrar_expedite_slot: Optional[str] = None
    bank_debt_noc_cleared: bool
    auction_reserve_met: bool
    status: str
    notes: Optional[str] = None
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

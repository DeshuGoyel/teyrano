"""Schemas for Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk (Slice S56)."""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_UTILITY_DESK_DISCLAIMER = (
    "Teyrano provides civic billing aggregation, auto-debit schedule monitoring, and cross-border "
    "currency reference rates. Utility provision and municipal assessments are governed by local utility "
    "statutory boards (e.g. DEWA, BBMP, MCGM) and payments are executed via licensed banking gateways."
)


class UtilityBillItemResponse(BaseModel):
    id: str
    account_id: str
    bill_period: str
    amount_local: float
    currency_local: str
    amount_converted: Optional[float] = None
    currency_converted: Optional[str] = None
    due_date: str
    status: str
    payment_clearance_ref: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PropertyUtilityAccountResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    owner_id: str
    utility_type: str
    provider_name: str
    account_consumer_number: str
    billing_cycle: str
    mandate_bank: Optional[str] = None
    mandate_status: str
    bills: List[UtilityBillItemResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PropertyUtilityDeskResponse(BaseModel):
    deal_room_id: str
    property_id: str
    accounts: List[PropertyUtilityAccountResponse] = []
    total_unpaid_local: float
    total_unpaid_converted: float
    currency_local: str
    currency_converted: str
    statutory_disclaimer: str = Field(default=STATUTORY_UTILITY_DESK_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class CreateUtilityAccountRequest(BaseModel):
    utility_type: str  # electricity, water, municipality_tax, broadband, gas
    provider_name: str
    account_consumer_number: str
    billing_cycle: Optional[str] = "monthly"
    mandate_bank: Optional[str] = None


class RecordBillPaymentRequest(BaseModel):
    payment_clearance_ref: str
    amount_paid: Optional[float] = None
    notes: Optional[str] = None

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, model_validator

TOURISM_PERMIT_DISCLAIMER = (
    "Checklist only — Teyrano is not a permit issuer. Confirm holiday-home and "
    "tourism-permit requirements, fees and tax with the market's tourism authority "
    "before relying on anything recorded here."
)


class TourismPermitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    permit_number: Optional[str] = None
    operator_name: Optional[str] = None
    qr_code_url: Optional[str] = None
    expiry_date: Optional[date] = None
    compliance_status: str
    tourism_fee_amount: Optional[Decimal] = None
    tourism_fee_currency: Optional[str] = None
    fee_source_citation: Optional[str] = None
    notes: Optional[str] = None
    disclaimer: str = TOURISM_PERMIT_DISCLAIMER
    created_at: datetime
    updated_at: datetime


class UpdateTourismPermitRequest(BaseModel):
    permit_number: Optional[str] = Field(None, max_length=100)
    operator_name: Optional[str] = Field(None, max_length=200)
    qr_code_url: Optional[str] = Field(None, max_length=500)
    expiry_date: Optional[date] = None
    compliance_status: Optional[str] = Field(
        None, description="not_started, applied, active, expired, revoked"
    )
    tourism_fee_amount: Optional[Decimal] = Field(None, ge=0)
    tourism_fee_currency: Optional[str] = Field(None, min_length=3, max_length=3)
    fee_source_citation: Optional[str] = Field(None, max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)

    @model_validator(mode="after")
    def fee_requires_citation(self):
        has_fee = self.tourism_fee_amount is not None
        set_citation = self.fee_source_citation is not None
        if has_fee and not set_citation:
            raise ValueError(
                "A tourism fee amount must include fee_source_citation naming where the figure comes from. "
                "Teyrano does not supply permit fee rates."
            )
        return self

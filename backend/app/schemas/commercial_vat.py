from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


PropertyClassification = Literal[
    "commercial_office",
    "retail_shop",
    "mixed_use_building",
    "warehouse",
]

CommercialVatStatus = Literal[
    "assessment_pending",
    "tax_invoice_issued",
    "rcm_declared",
    "settled",
]


class CommercialVatCreate(BaseModel):
    property_classification: PropertyClassification = "commercial_office"
    seller_fta_trn: str = Field(..., min_length=15, max_length=20)
    buyer_fta_trn: Optional[str] = Field(None, max_length=20)
    taxable_consideration_usd: float = Field(0.0, ge=0.0)
    vat_rate_pct: float = Field(5.0, ge=0.0, le=100.0)
    statutory_vat_amount_usd: float = Field(0.0, ge=0.0)
    input_tax_recoverable: bool = False
    reverse_charge_applicable: bool = False
    fta_tax_invoice_number: Optional[str] = Field(None, max_length=100)
    status: CommercialVatStatus = "assessment_pending"
    notes: Optional[str] = None


class CommercialVatUpdate(BaseModel):
    property_classification: Optional[PropertyClassification] = None
    seller_fta_trn: Optional[str] = Field(None, min_length=15, max_length=20)
    buyer_fta_trn: Optional[str] = Field(None, max_length=20)
    taxable_consideration_usd: Optional[float] = Field(None, ge=0.0)
    vat_rate_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    statutory_vat_amount_usd: Optional[float] = Field(None, ge=0.0)
    input_tax_recoverable: Optional[bool] = None
    reverse_charge_applicable: Optional[bool] = None
    fta_tax_invoice_number: Optional[str] = Field(None, max_length=100)
    status: Optional[CommercialVatStatus] = None
    notes: Optional[str] = None


class CommercialVatResponse(BaseModel):
    id: str
    deal_room_id: str
    property_classification: str
    seller_fta_trn: str
    buyer_fta_trn: Optional[str]
    taxable_consideration_usd: float
    vat_rate_pct: float
    statutory_vat_amount_usd: float
    input_tax_recoverable: bool
    reverse_charge_applicable: bool
    fta_tax_invoice_number: Optional[str]
    status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

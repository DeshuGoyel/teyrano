from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

class SellerRepatriationCalculationRequest(BaseModel):
    gross_sale_proceeds_usd: float = Field(..., gt=0.0)
    original_purchase_cost_usd: float = Field(..., gt=0.0)
    holding_period_months: int = Field(24, ge=1)
    cost_inflation_index_ratio: float = Field(1.10, ge=1.0, le=3.0)
    dtaa_treaty_applicable: bool = Field(True)

class SellerRepatriationClearanceUpdate(BaseModel):
    form_15ca_acknowledgment_number: Optional[str] = None
    form_15cb_udin_number: Optional[str] = None
    chartered_accountant_name: Optional[str] = None
    destination_bank_country: Optional[str] = Field(None, min_length=2, max_length=10)
    clearance_status: Optional[str] = Field(
        None,
        pattern="^(assessment_pending|udin_verified|bank_repatriation_cleared|repatriated)$",
    )
    notes: Optional[str] = None

class SellerRepatriationClearanceResponse(BaseModel):
    id: str
    deal_room_id: str
    seller_user_id: Optional[str]
    gross_sale_proceeds_usd: float
    original_purchase_cost_usd: float
    indexed_cost_of_acquisition_usd: float
    capital_gains_usd: float
    withholding_tax_tds_usd: float
    dtaa_tax_rate_percent: float
    form_15ca_acknowledgment_number: Optional[str]
    form_15cb_udin_number: Optional[str]
    chartered_accountant_name: Optional[str]
    net_repatriable_amount_usd: float
    destination_bank_country: str
    clearance_status: str
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

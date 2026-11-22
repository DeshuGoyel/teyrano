from typing import Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class CreateOrUpdateMunicipalTaxRequest(BaseModel):
    tax_authority: str = Field(default="bbmp_property_tax", description="bbmp_property_tax, bmc_property_tax, dubai_municipality_housing_fee")
    assessment_year: str = Field(default="2026-2027")
    annual_tax_due: float = Field(default=450.0, ge=0.0)
    currency: str = Field(default="USD")
    challan_reference_no: Optional[str] = None
    ca_form_15cb_required: bool = Field(default=True)


class UpdateMunicipalTaxStatusRequest(BaseModel):
    payment_status: Optional[str] = Field(None, description="pending, assessed, challan_generated, paid_verified, exempted")
    challan_reference_no: Optional[str] = None
    ca_form_15cb_status: Optional[str] = Field(None, description="not_started, documents_uploaded, ca_drafted, ca_certified, not_applicable")
    ca_membership_no: Optional[str] = None
    dossier_url: Optional[str] = None


class MunicipalTaxResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    property_id: str
    tax_authority: str
    assessment_year: str
    annual_tax_due: float
    currency: str
    challan_reference_no: str
    payment_status: str
    ca_form_15cb_required: bool
    ca_form_15cb_status: str
    ca_membership_no: str
    dossier_url: str
    disclaimer: str = (
        "Statutory municipal assessment record and Form 15CA/CB documentation tracker. "
        "Teyrano is not a tax authority or chartered accountancy firm; all tax payments are made directly to municipal treasuries."
    )
    created_at: datetime
    updated_at: datetime

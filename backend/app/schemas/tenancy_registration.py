"""Schemas for Digital Tenant Onboarding & Municipal Tenancy Registration (Slice S59)."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_TENANCY_DISCLAIMER = (
    "Teyrano provides digital contract scaffolding and municipal filing preparation. "
    "Statutory tenancy registration remains governed by local municipal registries (e.g., Dubai Land Department e-Ejari, "
    "Karnataka BBMP / Seva Sindhu, Maharashtra IGR). Security deposit escrow is held through licensed deposit custodians."
)


class DigitalTenancyResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    landlord_user_id: str
    tenant_name: str
    tenant_national_id_or_passport: str
    tenant_email: str
    tenant_phone: str
    lease_start_date: str
    lease_end_date: str
    annual_rent_amount: float
    security_deposit_amount: float
    currency: str
    ejari_or_municipal_system: str
    municipal_contract_number: Optional[str] = None
    registration_status: str
    deposit_custody_status: str
    certificate_ref: Optional[str] = None
    notes: Optional[str] = None
    registered_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_TENANCY_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class CreateTenancyRegistrationRequest(BaseModel):
    tenant_name: str
    tenant_national_id_or_passport: str
    tenant_email: str
    tenant_phone: str
    lease_start_date: str
    lease_end_date: str
    annual_rent_amount: float
    security_deposit_amount: float
    currency: Optional[str] = "AED"
    ejari_or_municipal_system: Optional[str] = "DUBAI_REST_E_EJARI"
    notes: Optional[str] = None


class UpdateTenancyStatusRequest(BaseModel):
    registration_status: Optional[str] = None  # signed_by_parties, submitted_to_portal, ejari_certificate_issued
    deposit_custody_status: Optional[str] = None  # held_in_licensed_deposit_scheme, released
    municipal_contract_number: Optional[str] = None
    certificate_ref: Optional[str] = None
    notes: Optional[str] = None

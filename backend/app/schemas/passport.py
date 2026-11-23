"""Slice S50: Cross-Border Digital Property Passport & Master Transaction Dossier Schemas"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field

STATUTORY_PASSPORT_DISCLAIMER = (
    "Teyrano Property Passport is an immutable cryptographic transaction ledger record. "
    "It consolidates recorded deal room artifacts, digital signatures, and audit trails. "
    "Official statutory property registration remains vested with the government land department "
    "or sub-registrar in the governing jurisdiction."
)


class PropertyPassportGenerateRequest(BaseModel):
    jurisdiction: Optional[str] = Field("AE_DIFC", description="Governing registry jurisdiction code")
    notes: Optional[str] = None


class PassportDossierItem(BaseModel):
    category: str
    item_title: str
    reference_id: str
    status: str
    verification_source: str
    timestamp: str


class PropertyPassportResponse(BaseModel):
    id: str
    deal_room_id: str
    property_id: str
    passport_number: str
    status: str
    jurisdiction: str
    sha256_checksum: str
    generated_at: datetime
    sealed_at: Optional[datetime] = None
    issued_to_name: str
    issued_to_id: str

    title_deed_ref: Optional[str] = None
    verification_score: int = 100
    closing_deed_ref: Optional[str] = None
    estamp_certificate_no: Optional[str] = None
    possession_certificate_no: Optional[str] = None
    rental_lease_ref: Optional[str] = None
    tax_repatriation_ref: Optional[str] = None
    will_registration_ref: Optional[str] = None
    audit_events_count: int = 0
    custody_hash: Optional[str] = None

    statutory_seal: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    dossier_items: List[PassportDossierItem] = []
    statutory_disclaimer: str = Field(default=STATUTORY_PASSPORT_DISCLAIMER)

    model_config = ConfigDict(from_attributes=True)


class PropertyPassportVerificationResponse(BaseModel):
    is_valid: bool = Field(..., alias="is_valid")
    passport_number: str
    sha256_checksum: str
    issued_to_name: str
    property_id: str
    property_title: Optional[str] = None
    city: Optional[str] = None
    country_code: Optional[str] = None
    jurisdiction: str
    status: str
    sealed_at: Optional[datetime] = None
    dossier_items: List[PassportDossierItem] = []
    verified_at: datetime
    statutory_disclaimer: str = Field(default=STATUTORY_PASSPORT_DISCLAIMER)

    model_config = ConfigDict(populate_by_name=True)

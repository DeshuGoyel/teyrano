from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


OwnershipPartitionStatus = Literal[
    "deliberation",
    "settlement_drafted",
    "buyout_funded",
    "partition_registered",
]


class OwnershipPartitionCreate(BaseModel):
    property_title_ref: str = Field(..., max_length=100)
    ownership_structure: str = Field("tenancy_in_common", max_length=50)
    co_owners_count: int = Field(2, ge=2)
    share_distribution_json: str = Field('{"owner_1_pct": 50, "owner_2_pct": 50}')
    partition_type: str = Field("partner_buyout", max_length=50)
    agreed_buyout_valuation_usd: float = Field(450000.0, ge=0.0)
    buyout_escrow_deposit_usd: float = Field(45000.0, ge=0.0)
    exit_party_name: str = Field(..., max_length=150)
    settlement_agreement_ref: Optional[str] = Field(None, max_length=100)
    status: OwnershipPartitionStatus = "deliberation"
    notes: Optional[str] = None


class OwnershipPartitionUpdate(BaseModel):
    ownership_structure: Optional[str] = Field(None, max_length=50)
    co_owners_count: Optional[int] = Field(None, ge=2)
    share_distribution_json: Optional[str] = None
    partition_type: Optional[str] = Field(None, max_length=50)
    agreed_buyout_valuation_usd: Optional[float] = Field(None, ge=0.0)
    buyout_escrow_deposit_usd: Optional[float] = Field(None, ge=0.0)
    exit_party_name: Optional[str] = Field(None, max_length=150)
    settlement_agreement_ref: Optional[str] = Field(None, max_length=100)
    status: Optional[OwnershipPartitionStatus] = None
    notes: Optional[str] = None


class OwnershipPartitionResponse(BaseModel):
    id: str
    deal_room_id: str
    initiator_user_id: Optional[str]
    property_title_ref: str
    ownership_structure: str
    co_owners_count: int
    share_distribution_json: str
    partition_type: str
    agreed_buyout_valuation_usd: float
    buyout_escrow_deposit_usd: float
    exit_party_name: str
    settlement_agreement_ref: Optional[str]
    status: OwnershipPartitionStatus
    notes: Optional[str]
    statutory_disclaimer: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class SnagItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    handover_id: str
    title: str
    area_name: str
    severity: str
    status: str
    photo_url: Optional[str] = None
    resolution_note: Optional[str] = None
    reported_by: str
    created_at: datetime
    updated_at: datetime


class CreateSnagItemRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=255, description="Brief description of the defect or snag")
    area_name: str = Field(default="General", max_length=100, description="Property zone: Living Room, Master Bedroom, Balcony, Kitchen, etc.")
    severity: str = Field(default="minor", description="Severity: minor, major, cosmetic")
    photo_url: Optional[str] = Field(None, max_length=500, description="Optional photo URL evidencing condition")


class UpdateSnagStatusRequest(BaseModel):
    status: str = Field(..., description="Target status: open, rectified, accepted_as_is")
    resolution_note: Optional[str] = Field(None, max_length=500, description="Notes on repair or agreed credit")


class RecordMeterReadingRequest(BaseModel):
    electricity_meter_reading: Optional[str] = Field(None, max_length=100)
    water_meter_reading: Optional[str] = Field(None, max_length=100)
    gas_meter_reading: Optional[str] = Field(None, max_length=100)
    utility_noc_status: Optional[str] = Field(None, max_length=50, description="pending, cleared, exempt")
    utility_noc_ref: Optional[str] = Field(None, max_length=100, description="Authority clearance reference or NOC certificate number")


class AcknowledgeKeyHandoverRequest(BaseModel):
    action: str = Field(..., description="Action: seller_release or buyer_acknowledge")
    handover_token: Optional[str] = Field(None, max_length=100, description="Physical handover or security lockbox token")
    inspection_notes: Optional[str] = Field(None, max_length=1000, description="Final condition signoff notes")


class PossessionHandoverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    deal_room_id: str
    status: str
    scheduled_date: Optional[datetime] = None
    possession_type: str

    electricity_meter_reading: Optional[str] = None
    water_meter_reading: Optional[str] = None
    gas_meter_reading: Optional[str] = None
    utility_noc_status: str
    utility_noc_ref: Optional[str] = None
    utility_cleared_at: Optional[datetime] = None

    keys_released_by_seller: bool
    keys_released_at: Optional[datetime] = None
    keys_acknowledged_by_buyer: bool
    keys_acknowledged_at: Optional[datetime] = None
    handover_token: Optional[str] = None

    snag_count: int
    snags_resolved_count: int
    inspection_notes: Optional[str] = None

    created_at: datetime
    updated_at: datetime
    snags: List[SnagItemResponse] = []
    disclaimer: str = Field(
        default="Teyrano records possession inspection reports, snag checklists, and utility meter transition tokens as a technology platform. Physical handover of keys and utility service connections are executed directly between transacting parties and certified utility authorities."
    )

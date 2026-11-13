"""Schemas for buyer saved listings / wishlist (S07)."""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class SavedListingCreate(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=2000)


class SavedListingUpdateNotes(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=2000)


class SavedListingStatus(BaseModel):
    is_saved: bool
    saved_at: Optional[datetime] = None
    notes: Optional[str] = None


class SavedListingItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    listing_id: str
    property_id: str
    title: str
    city: str
    country_code: str
    asking_price: float
    currency: str
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    carpet_area_sqft: Optional[float] = None
    status: str
    notes: Optional[str] = None
    checks_passed: int = 0
    checks_filed: int = 0
    checks_total: int = 7
    listed_on: Optional[str] = None
    saved_at: datetime

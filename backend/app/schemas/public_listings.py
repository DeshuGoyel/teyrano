from datetime import datetime
from typing import Literal
import re
from pydantic import BaseModel, Field, field_validator


class ListingQuery(BaseModel):
    country: str | None = Field(None, pattern=r"^[A-Za-z]{2}$")
    city: str | None = Field(None, min_length=1, max_length=255, pattern=r".*\S.*")
    page: int = Field(1, ge=1)
    limit: int = Field(20, ge=1, le=50)

    @field_validator("page", "limit", mode="before")
    @classmethod
    def integer_query(cls, value):
        if isinstance(value, str) and not re.fullmatch(r"-?[0-9]+", value):
            raise ValueError("must be an integer")
        return value


class ListingPrice(BaseModel):
    amount: float
    currency: str


class ListingLocation(BaseModel):
    city: str
    country: str
    approx_lat: float
    approx_lng: float


class PublicListingItem(BaseModel):
    id: str
    title: str
    price: ListingPrice
    location: ListingLocation
    source: Literal["agent-provided", "owner-provided"]
    last_updated: datetime
    checks_done: list[str]
    status: Literal["available", "unknown"]


class PublicListingsResponse(BaseModel):
    items: list[PublicListingItem]
    page: int
    total: int
    empty_reason: Literal["no_authorized_listings", "filters_no_match"] | None

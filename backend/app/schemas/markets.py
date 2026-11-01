"""Typed response for the public market map (S04).

The shape is deliberately narrow: it carries market aggregates and a curated city-center
coordinate, and nothing that could locate a home or a person. `markets.py` builds these
models field-by-field from `services.inventory.collect_inventory` rather than passing the
raw city dict through, so a listing-level field (address, lat/lng, society name, owner or
seller id, the individual homes list) cannot leak onto the public surface by accident.
"""

from typing import List, Optional

from pydantic import BaseModel


class MarketPriceBand(BaseModel):
    """A price range in one currency. Never merged across currencies."""
    currency: str
    min: Optional[float] = None
    max: Optional[float] = None


class MapMarketPin(BaseModel):
    """One market's marker: aggregate counts plus a curated, approximate center."""
    city: str
    country_code: Optional[str] = None
    slug: str
    lat: float
    lng: float
    homes: int
    with_evidence: int
    with_result: int
    fully_verified: int
    checks_possible: int
    checks_filed: int
    checks_passed: int
    price_range: List[MarketPriceBand] = []


class UnplacedMarket(BaseModel):
    """A market the ledger has homes in, but for which no centroid is curated.

    Reported rather than guessed: an unplaced market is counted in the totals and named,
    but gets no invented coordinate.
    """
    city: str
    country_code: Optional[str] = None
    homes: int


class MarketMapResponse(BaseModel):
    """Payload for `GET /markets/map`."""
    snapshot_at: str
    demo: bool
    tiles_url: str
    attribution: str
    note: str
    totals: dict
    markets: List[MapMarketPin] = []
    unplaced: List[UnplacedMarket] = []

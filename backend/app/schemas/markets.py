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


class CatalogueCheck(BaseModel):
    """One of the seven registry badges on a home, filed or not.

    A badge nobody ran is present with ``filed`` false rather than omitted: "3 of 7
    checked" is only honest when the other four are visible as unchecked.
    """
    key: str
    label: str
    filed: bool
    passed: bool
    source: Optional[str] = None
    reference: Optional[str] = None
    verified_on: Optional[str] = None


class CatalogueAllInLine(BaseModel):
    key: str
    label: str
    amount: float


class CatalogueAllIn(BaseModel):
    """The zero-surprise all-in estimate for one home, from a jurisdiction pack.

    ``currency`` is the pack's; when the listing is stored in a different one
    ``currency_mismatch`` names it and the number is left unconverted rather than
    invented. ``provenance`` carries the reference-rate notes so the reader can see
    what the estimate stands on. This is an estimate off statutory reference rates.
    """
    list_price: float
    total: Optional[float]
    currency: str
    listing_currency: Optional[str] = None
    currency_mismatch: bool = False
    tds_withheld: Optional[float] = None
    state_code: Optional[str] = None
    construction_stage: Optional[str] = None
    lines: List[CatalogueAllInLine] = []
    provenance: List[str] = []


class CatalogueCard(BaseModel):
    """A public, anonymous buyer-facing listing card.

    Built field-by-field from the inventory aggregation, so a private column (address,
    lat/lng, society name, owner or seller id) cannot reach it by accident. The badge
    count and the all-in total come from the same aggregation the map pin and the
    prerendered page read, so a card, a home page and a compare row cannot disagree.
    """
    id: str
    path: str
    title: str
    city: str
    photo_url: Optional[str] = None
    country_code: Optional[str] = None
    price: float
    currency: str
    listing_type: Optional[str] = None
    rent_frequency: Optional[str] = None
    price_per_sqft: Optional[float] = None
    is_negotiable: bool = False
    property_type: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[int] = None
    carpet_area_sqft: Optional[float] = None
    rera_id: Optional[str] = None
    oc_cc_status: Optional[str] = None
    listed_on: Optional[str] = None
    checks: List[CatalogueCheck] = []
    checks_filed: int
    checks_passed: int
    checks_total: int
    all_in: CatalogueAllIn


class CatalogueMarket(BaseModel):
    """One market with its homes, as the buyer homepage groups them."""
    city: str
    country_code: Optional[str] = None
    slug: str
    homes: int
    with_evidence: int
    with_result: int
    fully_verified: int
    checks_possible: int
    checks_filed: int
    checks_passed: int
    latest_verified_on: Optional[str] = None
    price_range: List[MarketPriceBand] = []
    listings: List[CatalogueCard] = []


class CatalogueResponse(BaseModel):
    """Payload for `GET /markets/catalogue` - the real buyer catalogue feed.

    ``demo`` is the label-by-data signal: when true the front end shows the sample
    banner and per-card Sample chip; when false it shows neither. ``note`` says out
    loud what a marker and a badge count are, so a reader never mistakes an estimate
    or an unrun check for a verified fact.
    """
    snapshot_at: str
    demo: bool
    note: str
    totals: dict
    markets: List[CatalogueMarket] = []


class CatalogueSearchResponse(BaseModel):
    """A bounded page of public catalogue results, filtered from active ledger rows."""
    snapshot_at: str
    demo: bool
    note: str
    total: int
    page: int
    page_size: int
    has_more: bool
    results: List[CatalogueCard] = []

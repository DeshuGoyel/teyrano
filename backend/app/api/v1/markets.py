"""Public market map (S04): where the ledger actually has ACTIVE inventory.

One anonymous, read-only endpoint that feeds a world map of *markets*, not homes. It
aggregates the same way the prerendered city pages do - straight from the ledger via
`services.inventory.collect_inventory` - so a pin and a page can never disagree, and it
places each market at a curated approximate city center from
`services.market_centroids`. Zero ACTIVE listings yields zero markers: nothing is drawn
that the database does not hold, and a market with no curated center is reported as
unplaced rather than given an invented coordinate.

Private by construction: only market-level aggregates and a city-center point leave this
route. Address, exact geo, society name, owner/seller id and the individual-home list the
raw aggregation carries are dropped by building the typed response field-by-field.
"""

from typing import Any, Dict, List

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.schemas.markets import (
    MarketMapResponse,
    MarketPriceBand,
    MapMarketPin,
    UnplacedMarket,
)
from app.services.inventory import collect_inventory
from app.services.market_centroids import centroid_for

router = APIRouter(prefix="/markets", tags=["Markets"])

# Says out loud what a marker is, so a reader never mistakes a city dot for a home.
_MAP_NOTE = (
    "Markers show markets with live inventory, placed at an approximate city center. "
    "They never show a home's location or address."
)


def _pin_for(city: Dict[str, Any], lat: float, lng: float) -> MapMarketPin:
    bands: List[MarketPriceBand] = [
        MarketPriceBand(currency=b["currency"], min=b["min"], max=b["max"])
        for b in city["price_range"]
    ]
    return MapMarketPin(
        city=city["city"],
        country_code=city["country_code"],
        slug=city["slug"],
        lat=lat,
        lng=lng,
        homes=city["homes"],
        with_evidence=city["with_evidence"],
        with_result=city["with_result"],
        fully_verified=city["fully_verified"],
        checks_possible=city["checks_possible"],
        checks_filed=city["checks_filed"],
        checks_passed=city["checks_passed"],
        price_range=bands,
    )


@router.get("/map", response_model=MarketMapResponse)
async def market_map(db: AsyncSession = Depends(get_db)) -> MarketMapResponse:
    """Aggregate every ACTIVE listing by market and place each at its curated center."""
    snapshot = await collect_inventory(db)

    pins: List[MapMarketPin] = []
    unplaced: List[UnplacedMarket] = []
    for city in snapshot["cities"]:
        center = centroid_for(city["city"], city["country_code"])
        if center is None:
            # A real market with real homes, but no curated coordinate: counted and
            # named, never given a guessed pin.
            unplaced.append(
                UnplacedMarket(
                    city=city["city"],
                    country_code=city["country_code"],
                    homes=city["homes"],
                )
            )
            continue
        lat, lng = center
        pins.append(_pin_for(city, lat, lng))

    return MarketMapResponse(
        snapshot_at=snapshot["generated_at"],
        demo=snapshot["demo"],
        tiles_url=settings.MAP_TILES_URL,
        attribution=settings.MAP_ATTRIBUTION,
        note=_MAP_NOTE,
        totals=snapshot["totals"],
        markets=pins,
        unplaced=unplaced,
    )

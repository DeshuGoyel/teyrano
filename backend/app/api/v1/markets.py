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
    CatalogueAllIn,
    CatalogueAllInLine,
    CatalogueCard,
    CatalogueCheck,
    CatalogueMarket,
    CatalogueResponse,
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

# Says what a badge count and an all-in total are, so a buyer never mistakes an estimate
# or an unrun check for a verified fact.
_CATALOGUE_NOTE = (
    "Every home here is an ACTIVE listing read from the ledger. A check count is the "
    "number of registry badges a reviewer has filed a passed result against, out of seven; "
    "an unrun check is shown as not checked, never as passed. The all-in total is an "
    "estimate off published reference rates for the jurisdiction, not a quote."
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


def _card_for(listing: Dict[str, Any], city: Dict[str, Any]) -> CatalogueCard:
    """One buyer card, built field-by-field from the aggregation.

    The aggregation already drops the private columns (address, lat/lng, society name,
    owner/seller id), and naming every field here keeps that a fact rather than a hope:
    a column added to the raw dict later does not reach this response until it is added
    to this constructor on purpose.
    """
    all_in = listing["all_in"]
    return CatalogueCard(
        id=listing["id"],
        path=listing["path"],
        title=listing["title"],
        city=city["city"],
        country_code=city["country_code"],
        price=listing["price"],
        currency=listing["currency"],
        price_per_sqft=listing["price_per_sqft"],
        is_negotiable=listing["is_negotiable"],
        property_type=listing["property_type"],
        bedrooms=listing["bedrooms"],
        bathrooms=listing["bathrooms"],
        carpet_area_sqft=listing["carpet_area_sqft"],
        rera_id=listing["rera_id"],
        oc_cc_status=listing["oc_cc_status"],
        listed_on=listing["listed_on"],
        checks=[CatalogueCheck(**check) for check in listing["checks"]],
        checks_filed=listing["checks_filed"],
        checks_passed=listing["checks_passed"],
        checks_total=listing["checks_total"],
        all_in=CatalogueAllIn(
            list_price=all_in["list_price"],
            total=all_in["total"],
            currency=all_in["currency"],
            listing_currency=all_in["listing_currency"],
            currency_mismatch=all_in["currency_mismatch"],
            tds_withheld=all_in["tds_withheld"],
            state_code=all_in["state_code"],
            construction_stage=all_in["construction_stage"],
            lines=[CatalogueAllInLine(**line) for line in all_in["lines"]],
            provenance=all_in["provenance"],
        ),
    )


@router.get("/catalogue", response_model=CatalogueResponse)
async def buyer_catalogue(db: AsyncSession = Depends(get_db)) -> CatalogueResponse:
    """The public buyer catalogue: every ACTIVE home, with its real check counts.

    Anonymous and read-only. It aggregates through the same `collect_inventory` the map
    and the prerendered city pages use, so a card, a map pin and `/buy/{city}/` cannot
    report different numbers for one market. Zero ACTIVE listings yields zero homes:
    nothing is drawn or listed that the database does not hold, and a demo snapshot is
    flagged so the front end can label it by data rather than by build."""
    snapshot = await collect_inventory(db)

    markets = [
        CatalogueMarket(
            city=city["city"],
            country_code=city["country_code"],
            slug=city["slug"],
            homes=city["homes"],
            with_evidence=city["with_evidence"],
            with_result=city["with_result"],
            fully_verified=city["fully_verified"],
            checks_possible=city["checks_possible"],
            checks_filed=city["checks_filed"],
            checks_passed=city["checks_passed"],
            latest_verified_on=city["latest_verified_on"],
            price_range=[
                MarketPriceBand(currency=b["currency"], min=b["min"], max=b["max"])
                for b in city["price_range"]
            ],
            listings=[_card_for(listing, city) for listing in city["listings"]],
        )
        for city in snapshot["cities"]
    ]

    return CatalogueResponse(
        snapshot_at=snapshot["generated_at"],
        demo=snapshot["demo"],
        note=_CATALOGUE_NOTE,
        totals=snapshot["totals"],
        markets=markets,
    )

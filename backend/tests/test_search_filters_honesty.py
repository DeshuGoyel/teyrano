"""POST /search/properties must honour the filters its request schema advertises.

ai-honesty invariant 12 (an advertised capability is a claim) + the documented
trap "a wrong filter is worse than no filter: the caller sees plausible results
and no error". ``PropertySearchRequest`` exposes ``min_area``/``max_area``,
``furnishing``, ``currency`` and ``geo_lat``/``geo_lng``/``radius_km`` (and the
OpenAPI contract and docstring advertise "geospatial" search), but the endpoint
applied none of them - it returned unfiltered rows that simply *looked* filtered.

Each test seeds two homes that differ only along the axis under test, sends the
corresponding filter, and asserts the wrong home is dropped. Before the fix all
four fail because the parameter is silently ignored.
"""
from datetime import datetime, timezone

import pytest

from app.models.models import User, Workspace
from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType

pytestmark = pytest.mark.asyncio

SEARCH_URL = "/api/v1/search/properties"


async def _seed_home(**kw):
    """Write one ACTIVE home, exposing the columns the filters are meant to read."""
    from tests.conftest import TestSessionLocal

    async with TestSessionLocal() as session:
        owner = User(email=f"sf-{kw['title']}@teyrano.example", name="SF Owner",
                     password_hash="not-a-real-hash")
        session.add(owner)
        await session.flush()
        session.add(Workspace(name="SF Workspace", owner_id=owner.id, plan="pro"))

        prop = Property(
            owner_id=owner.id, title=kw["title"], city=kw.get("city", "Delhi"),
            country_code=kw.get("country_code", "IN"),
            property_type=PropertyType.APARTMENT,
            carpet_area_sqft=kw.get("carpet_area_sqft"),
            built_up_area_sqft=kw.get("built_up_area_sqft"),
            furnishing=kw.get("furnishing"),
            geo_lat=kw.get("geo_lat"), geo_lng=kw.get("geo_lng"),
        )
        session.add(prop)
        await session.flush()
        session.add(Listing(
            property_id=prop.id, seller_id=owner.id, listing_type=ListingType.SALE,
            asking_price=kw["price"], currency=kw.get("currency", "USD"),
            status=ListingStatus.ACTIVE,
            created_at=datetime(2026, 9, 1, tzinfo=timezone.utc),
        ))
        await session.commit()
        return prop.id


async def _ids(client, payload):
    res = await client.post(SEARCH_URL, json=payload)
    assert res.status_code == 200, res.text
    return {r["property_id"] for r in res.json()["results"]}


async def test_min_area_filter_drops_smaller_homes(async_client):
    tiny = await _seed_home(title="tiny", carpet_area_sqft=600.0, price=100000)
    big = await _seed_home(title="spacious", carpet_area_sqft=1800.0, price=100000)

    ids = await _ids(async_client, {"min_area": 1200})
    # The small home must be excluded, not silently returned next to the big one.
    assert ids == {big}, ids


async def test_furnishing_filter_is_honoured(async_client):
    furnished = await _seed_home(title="furnished", carpet_area_sqft=900.0, price=100000,
                                 furnishing="fully-furnished")
    await _seed_home(title="bare", carpet_area_sqft=900.0, price=100000,
                     furnishing="unfurnished")

    ids = await _ids(async_client, {"furnishing": "fully-furnished"})
    assert ids == {furnished}, ids


async def test_geo_radius_returns_only_homes_within_the_circle(async_client):
    # Connaught Place, New Delhi.
    near = await _seed_home(title="near", carpet_area_sqft=900.0, price=100000,
                            geo_lat=28.6315, geo_lng=77.2167)
    # Mumbai, ~1,150 km away — must not survive a 10 km radius around Delhi.
    await _seed_home(title="far", carpet_area_sqft=900.0, price=100000,
                     city="Mumbai", geo_lat=19.0760, geo_lng=72.8777)

    ids = await _ids(async_client, {
        "geo_lat": 28.6315, "geo_lng": 77.2167, "radius_km": 10,
    })
    assert ids == {near}, ids


async def test_price_is_normalised_to_the_declared_currency(async_client):
    # 1,000,000 INR is ~12,000 USD, comfortably under a 100,000 USD ceiling.
    ok = await _seed_home(title="inr_home", carpet_area_sqft=900.0, price=1_000_000,
                          currency="INR")
    # 20,000,000 INR is ~240,000 USD, over the ceiling -> must stay out.
    await _seed_home(title="inr_pricey", carpet_area_sqft=900.0, price=20_000_000,
                     currency="INR")

    ids = await _ids(async_client, {"max_price": 100_000, "currency": "USD"})
    # Raw (unnormalised) comparison would drop BOTH (1,000,000 > 100,000), so a
    # correct result proves the ceiling was read as USD, not as the stored number.
    assert ids == {ok}, ids

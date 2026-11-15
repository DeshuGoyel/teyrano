"""The public market map (S04) reads the ledger and leaks nothing.

These pin the honesty contract for the map endpoint specifically: an empty catalogue
draws no markers, a known market is placed at its curated city center (never a home's
exact geo), a market with no curated center is reported unplaced rather than guessed,
and none of the private columns the public DTO whitelist excludes (address, lat/lng,
society name, owner/seller id) - nor the individual-home list the raw aggregation
carries - may reach the response.
"""
from datetime import datetime, timezone

import pytest
import pytest_asyncio

from app.models.models import User, Workspace
from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType
from app.models.verification import VerificationRecord
from app.services.market_centroids import CENTROIDS, centroid_for

pytestmark = pytest.mark.asyncio

MAP_URL = "/api/v1/markets/map"


async def _seed_home(
    *, city="Dubai", country_code="AE", price=2_400_000.0, currency="AED",
    status=ListingStatus.ACTIVE, title="Apt", checks=None,
) -> None:
    """Write one ACTIVE home (plus owner/workspace/optional badge) to the test DB."""
    from tests.conftest import TestSessionLocal

    async with TestSessionLocal() as session:
        owner = User(email=f"map-{city.lower().replace(' ', '')}@teyrano.example", name="Map Owner",
                     password_hash="not-a-real-hash")
        session.add(owner)
        await session.flush()
        workspace = Workspace(name="Map Workspace", owner_id=owner.id, plan="pro")
        session.add(workspace)
        await session.flush()

        prop = Property(
            owner_id=owner.id, title=title, city=city, country_code=country_code,
            property_type=PropertyType.APARTMENT, bedrooms=2, carpet_area_sqft=1_100.0,
            address_line1="Private Road 12", postal_code="000000", geo_lat=25.9991, geo_lng=55.9992,
            society_name="Palm Hidden Towers", rera_id="ORN-7788",
        )
        session.add(prop)
        await session.flush()
        listing = Listing(
            property_id=prop.id, seller_id=owner.id, listing_type=ListingType.SALE,
            asking_price=price, currency=currency, price_per_sqft=1_600.0, status=status,
            created_at=datetime(2026, 9, 12, tzinfo=timezone.utc),
        )
        session.add(listing)
        if checks is not None:
            session.add(
                VerificationRecord(
                    property_id=prop.id, workspace_id=workspace.id, property_title=title,
                    city=city, checks=checks, status="in_review", created_by=owner.id,
                )
            )
        await session.commit()


@pytest_asyncio.fixture(autouse=True)
async def _isolate_db():
    """Ensure the endpoint's read sees a fresh schema for each test.

    conftest's autouse fixture creates/drops the tables per test; this pins the seed
    helper's assumption that `get_db` (overridden to TestSessionLocal) shares that engine.
    """
    yield


async def test_empty_ledger_draws_nothing(async_client):
    body = (await async_client.get(MAP_URL)).json()
    assert body["markets"] == []
    assert body["unplaced"] == []
    assert body["totals"]["active_listings"] == 0
    # The basemap and honesty note are always present, even with zero markers, so the
    # page still renders an honest empty map rather than a blank error.
    assert body["tiles_url"] and body["attribution"]
    assert "never show a home" in body["note"].lower()
    assert "approximate city-center coordinate" in body["note"].lower()
    assert "not a real-time availability feed" in body["note"].lower()


async def test_known_market_is_placed_at_its_curated_center(async_client):
    await _seed_home(checks={
        "check_1": {"passed": True, "source": "Dubai Land Department", "ref": "DLD-44",
                    "auditor": "A. Rao",
                    "verified_at": datetime(2026, 10, 4, tzinfo=timezone.utc).isoformat()},
    })
    response = await async_client.get(MAP_URL)
    assert response.status_code == 200
    body = response.json()
    assert len(body["markets"]) == 1
    dubai = body["markets"][0]
    assert (dubai["city"], dubai["slug"], dubai["country_code"]) == ("Dubai", "dubai", "AE")
    # Placed at the curated city center, NOT the home's geo_lat/geo_lng (25.9991 / 55.9992).
    assert dubai["lat"] == pytest.approx(CENTROIDS["dubai|AE"][0])
    assert dubai["lng"] == pytest.approx(CENTROIDS["dubai|AE"][1])
    assert dubai["homes"] == 1
    assert dubai["with_evidence"] == 1
    assert dubai["checks_passed"] == 1
    assert dubai["price_range"] == [{"currency": "AED", "min": 2_400_000.0, "max": 2_400_000.0}]


async def test_uncurated_market_is_reported_unplaced_never_guessed(async_client):
    await _seed_home(city="Frampton upon Trym", country_code="UK")
    body = (await async_client.get(MAP_URL)).json()
    assert body["markets"] == []           # no invented coordinate
    assert len(body["unplaced"]) == 1
    unplaced = body["unplaced"][0]
    assert unplaced["city"] == "Frampton upon Trym"
    assert unplaced["country_code"] == "UK"
    assert unplaced["homes"] == 1
    assert "lat" not in unplaced and "lng" not in unplaced


async def test_response_carries_no_private_field(async_client):
    await _seed_home()
    text = (await async_client.get(MAP_URL)).text.lower()
    for leaked in ("private road", "palm hidden towers", "postal_code", "geo_lat",
                   "geo_lng", "address_line1", "owner_id", "seller_id", "society_name",
                   "\"listings\"", "rera_id", "orn-7788", "25.9991", "55.9992"):
        assert leaked not in text, f"{leaked} reached the public map response"


async def test_demo_flag_is_read_from_the_environment(async_client, monkeypatch):
    monkeypatch.delenv("INVENTORY_IS_DEMO", raising=False)
    assert (await async_client.get(MAP_URL)).json()["demo"] is False
    monkeypatch.setenv("INVENTORY_IS_DEMO", "1")
    assert (await async_client.get(MAP_URL)).json()["demo"] is True


async def test_centroids_are_valid_coordinates_and_lookup_is_case_insensitive():
    for key, (lat, lng) in CENTROIDS.items():
        assert "|" in key
        assert -90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0, f"{key} is not a real point"
    # Lookup mirrors collect_inventory's key shape: trimmed, lower city, upper country.
    assert centroid_for("  Dubai ", "ae") == CENTROIDS["dubai|AE"]
    assert centroid_for("Atlantis", "ZZ") is None      # unknown -> None, never a guess

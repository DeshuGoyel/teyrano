"""Honest market-intelligence tests.

Previously /search/trending, /search/wanted, /ai/market-insights and /ai/valuation
returned hard-coded real-world numbers ("14.2k searches", avg ₹10,450/sqft,
comparables_count=24, "rising (+8.2% YoY)") that no data backed — and /ai/valuation
also crashed (500) because it built AllInCostResponse with field names the schema
does not have and asserted a market_trend that violated its own regex.

These tests pin the corrected behaviour: every figure is derived from the platform's
own ACTIVE listings, provenance is attached, and where data genuinely does not exist
the response says so instead of inventing a number.
"""
import pytest
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from app.models.property import (
    Property, Listing, ListingType, ListingStatus, PropertyType,
)

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
SEARCH = "/api/v1/search"
AI = "/api/v1/ai"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Intel User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _uid(client, headers) -> str:
    return (await client.get(f"{AUTH}/me", headers=headers)).json()["id"]


async def _listing(
    client, owner_headers, *, city="IntelCity", country_code="IN",
    ppsf=None, asking_price=1_000_000.0, currency="INR",
    inquiry=0, view=0, status=ListingStatus.ACTIVE,
) -> str:
    uid = await _uid(client, owner_headers)
    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=uid, title="Apt", city=city, country_code=country_code,
            property_type=PropertyType.APARTMENT, built_up_area_sqft=1000.0,
        )
        session.add(prop)
        await session.flush()
        listing = Listing(
            property_id=prop.id, seller_id=uid, listing_type=ListingType.SALE,
            asking_price=asking_price, currency=currency, price_per_sqft=ppsf,
            inquiry_count=inquiry, view_count=view, status=status,
        )
        session.add(listing)
        await session.commit()
        return listing.id


async def test_trending_ranks_by_real_engagement(async_client: AsyncClient):
    owner = await _register(async_client, "intel.trend@secmail.io")
    # A: 5 inquiries + 5 views = 10 engagement; B: 1 + 0 = 1.
    await _listing(async_client, owner, ppsf=1000.0, inquiry=5, view=5)
    await _listing(async_client, owner, ppsf=3000.0, inquiry=1, view=0)

    res = await async_client.get(f"{SEARCH}/trending")
    assert res.status_code == 200, res.text
    rows = res.json()
    assert rows, "trending should surface real active-listing markets"
    # Highest-engagement market first, and the "searches" slot now carries an
    # honest engagement label — not the old fabricated "14.2k this week".
    assert rows[0]["engagement"] >= rows[-1]["engagement"]
    assert "inquiries" in rows[0]["searches"]
    assert all("14.2k" not in r["searches"] for r in rows)
    assert rows[0]["data_source"] == "platform_active_listing_engagement"


async def test_market_insights_computed_from_inventory(async_client: AsyncClient):
    owner = await _register(async_client, "intel.insights@secmail.io")
    await _listing(async_client, owner, ppsf=1000.0)
    await _listing(async_client, owner, ppsf=3000.0)

    res = await async_client.get(f"{AI}/market-insights?city=IntelCity&country_code=IN")
    assert res.status_code == 200, res.text
    body = res.json()
    # median of [1000, 3000]
    assert body["avg_price_sqft"] == 2000.0
    assert body["provenance"]["sample_size"] == 2
    # Only 2 comparable listings -> not enough history for a trend claim.
    assert body["price_trend_label"] == "insufficient_history"
    assert body["provenance"]["has_enough_history"] is False
    # No fabricated forward-looking claims.
    assert body["infrastructure_catalysts"] == []


async def test_market_insights_empty_city_is_honest(async_client: AsyncClient):
    res = await async_client.get(f"{AI}/market-insights?city=Nowhere&country_code=IN")
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["avg_price_sqft"] is None
    assert body["demand_score"] == 0.0
    assert body["supply_status"] == "no_active_listings"
    assert body["provenance"]["sample_size"] == 0


async def test_valuation_no_longer_500s_and_is_honest(async_client: AsyncClient):
    owner = await _register(async_client, "intel.val@secmail.io")
    await _listing(async_client, owner, ppsf=1000.0)
    await _listing(async_client, owner, ppsf=3000.0)

    res = await async_client.post(
        f"{AI}/valuation", headers=owner,
        json={"city": "IntelCity", "country_code": "IN", "area_sqft": 1000.0},
    )
    assert res.status_code == 200, res.text  # previously a 500 (bad AllInCost fields)
    body = res.json()
    assert body["comparables_count"] == 2
    assert body["confidence"] == "low"          # derived from tiny sample
    assert body["data_source"] == "comparable_active_listings"
    assert body["market_trend"] in {"rising", "stable", "falling", "insufficient_history"}
    # The AllInCost sub-object now actually validates against its schema.
    aic = body["all_in_cost"]
    assert {"legal_fees", "agent_commission", "other_charges", "total_cost"} <= set(aic)
    assert aic["total_cost"] > aic["legal_fees"]


async def test_valuation_reference_fallback_when_no_comps(async_client: AsyncClient):
    owner = await _register(async_client, "intel.nocomp@secmail.io")
    # A country we have no listings in -> honest reference-band fallback.
    res = await async_client.post(
        f"{AI}/valuation", headers=owner,
        json={"city": "Ghosttown", "country_code": "NZ", "area_sqft": 1000.0},
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["comparables_count"] == 0
    assert body["confidence"] == "low"
    assert body["data_source"] == "reference_heuristic_no_local_comparables"
    assert body["currency"] == "USD"


async def test_valuation_comparable_count_and_source_never_disagree(async_client: AsyncClient):
    """The AVM self-contradiction, killed at the source.

    comparables_count and the price/sqft were computed from *different* scopes:
    the rate filtered city AND country, the count fell back to city alone. So a
    Dubai home the frontend sent as country 'IN' came back saying "2 comparable
    listings" on one line and "no local comparable listings available" on the
    next - a reference band dressed up as an evidence-backed reading. Both numbers
    must now trace to the SAME resolved row set, so they can never disagree."""
    owner = await _register(async_client, "intel.scope@secmail.io")
    # Two ACTIVE homes in a city, but stored under the UAE country code.
    await _listing(async_client, owner, city="DubaiScope", country_code="AE", ppsf=1400.0)
    await _listing(async_client, owner, city="DubaiScope", country_code="AE", ppsf=1600.0)

    # Value the SAME city under a DIFFERENT country (exactly what the AVM form's
    # hardcoded country_code:'IN' produced for a Dubai home).
    res = await async_client.post(
        f"{AI}/valuation", headers=owner,
        json={"city": "DubaiScope", "country_code": "IN", "area_sqft": 1000.0},
    )
    assert res.status_code == 200, res.text
    body = res.json()

    # Invariant: the sample count and the data source describe the same scope.
    if body["data_source"] == "comparable_active_listings":
        assert body["comparables_count"] > 0
    else:
        assert body["comparables_count"] == 0, (
            "comparables_count=%s contradicts data_source=%s - the count was drawn "
            "from a wider scope than the rate" % (body["comparables_count"], body["data_source"]))
    # And the methodology must not assert a comparable median when none was used.
    if body["data_source"] != "comparable_active_listings":
        assert "comparable ACTIVE listings" not in body["methodology"]

    # The same city valued under its real country does find its comparables, and
    # the count and source agree there too.
    res2 = await async_client.post(
        f"{AI}/valuation", headers=owner,
        json={"city": "DubaiScope", "country_code": "AE", "area_sqft": 1000.0},
    )
    assert res2.status_code == 200, res2.text
    body2 = res2.json()
    assert body2["data_source"] == "comparable_active_listings"
    assert body2["comparables_count"] == 2
    assert body2["currency"] == "AED"


async def test_wanted_is_honest_empty(async_client: AsyncClient):
    res = await async_client.get(f"{SEARCH}/wanted")
    assert res.status_code == 200, res.text
    # No anonymized public buyer board exists -> never expose fabricated or
    # tenant-private waitlists.
    assert res.json() == []

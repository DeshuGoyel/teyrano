"""Public listing search must embed the property brief used by the catalogue UI.

The discovery cards render title/city/beds/verification from the search payload.
Before the ``ListingSearchItem`` DTO, search only carried listing fields
(``property_id``), which forced an N+1 detail fetch per card. This pins that each
result carries its eager-loaded property block so the UI can render honestly
from one request.
"""
import pytest
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from app.models.property import Property, Listing, ListingType, ListingStatus, PropertyType

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
LIS = "/api/v1/listings"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Catalogue Seller", "password": PW})
    assert res.status_code == 201, res.text
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    uid = (await client.get(f"{AUTH}/me", headers=headers)).json()["id"]
    return headers, uid


async def _seed_active_listing(owner_id: str, *, title: str, city: str, society: str, bedrooms: int):
    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=owner_id,
            title=title,
            city=city,
            society_name=society,
            property_type=PropertyType.APARTMENT,
            bedrooms=bedrooms,
        )
        session.add(prop)
        await session.flush()
        listing = Listing(
            property_id=prop.id,
            seller_id=owner_id,
            listing_type=ListingType.SALE,
            asking_price=1_000_000.0,
            currency="INR",
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        return listing.id


async def test_listing_search_embeds_property_brief(async_client: AsyncClient):
    headers, uid = await _register(async_client, "catalogue.search@secmail.io")

    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=uid, title="Sea Breeze Villa", city="Panaji",
            property_type=PropertyType.VILLA, bedrooms=4, bathrooms=5,
            carpet_area_sqft=3200.0, rera_id="RERA-XYZ-001",
        )
        session.add(prop)
        await session.flush()
        listing = Listing(
            property_id=prop.id, seller_id=uid, listing_type=ListingType.SALE,
            asking_price=42_000_000.0, currency="INR", status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        listing_id = listing.id

    res = await async_client.get(f"{LIS}/")
    assert res.status_code == 200, res.text
    items = {it["id"]: it for it in res.json()["results"]}
    assert listing_id in items, "the active listing should appear in public search"

    brief = items[listing_id]["property"]
    assert brief is not None, "search result must include the embedded property brief"
    assert brief["title"] == "Sea Breeze Villa"
    assert brief["city"] == "Panaji"
    assert brief["bedrooms"] == 4
    assert brief["rera_id"] == "RERA-XYZ-001"
    # Non-null trust fields come from model defaults, proving the brief is safe
    # to serialize for freshly-created properties too.
    assert brief["is_verified"] is False
    assert brief["verification_level"] == "self_declared"
    assert brief["trust_score"] == 0


async def test_listing_search_matches_public_title_city_and_society(async_client: AsyncClient):
    _, owner_id = await _register(async_client, "catalogue.search-fields@secmail.io")
    title_match = await _seed_active_listing(
        owner_id, title="Canal View Apartment", city="Dubai", society="Creek Homes", bedrooms=2,
    )
    city_match = await _seed_active_listing(
        owner_id, title="Garden Flat", city="Mumbai", society="Palm Courts", bedrooms=3,
    )
    await _seed_active_listing(
        owner_id, title="Hilltop Villa", city="Pune", society="Garden Estate", bedrooms=4,
    )

    for term, expected_id in (("Canal", title_match), ("Dubai", title_match), ("Palm Courts", city_match)):
        res = await async_client.get(f"{LIS}/", params={"search": term})
        assert res.status_code == 200, res.text
        body = res.json()
        assert body["total"] == 1
        assert [item["id"] for item in body["results"]] == [expected_id]

    # LIKE metacharacters are literal input, not accidental wildcards.
    res = await async_client.get(f"{LIS}/", params={"search": "%"})
    assert res.status_code == 200, res.text
    assert res.json()["total"] == 0


async def test_listing_search_combines_filters_and_reports_pagination(async_client: AsyncClient):
    _, owner_id = await _register(async_client, "catalogue.pagination@secmail.io")
    first = await _seed_active_listing(
        owner_id, title="Dubai Creek Home A", city="Dubai", society="Creek One", bedrooms=2,
    )
    second = await _seed_active_listing(
        owner_id, title="Dubai Creek Home B", city="Dubai", society="Creek Two", bedrooms=3,
    )
    await _seed_active_listing(
        owner_id, title="Mumbai Creek Home", city="Mumbai", society="Creek Three", bedrooms=3,
    )

    filtered = await async_client.get(f"{LIS}/", params={
        "city": "Dubai", "bedrooms": 2, "search": "Creek", "page_size": 1, "page": 1,
    })
    assert filtered.status_code == 200, filtered.text
    assert filtered.json()["total"] == 2
    assert len(filtered.json()["results"]) == 1
    assert filtered.json()["has_more"] is True

    second_page = await async_client.get(f"{LIS}/", params={
        "city": "Dubai", "bedrooms": 2, "search": "Creek", "page_size": 1, "page": 2,
    })
    assert second_page.status_code == 200, second_page.text
    assert second_page.json()["page"] == 2
    assert second_page.json()["total"] == 2
    assert second_page.json()["has_more"] is False
    assert len(second_page.json()["results"]) == 1
    page_ids = {filtered.json()["results"][0]["id"], second_page.json()["results"][0]["id"]}
    assert page_ids == {first, second}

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
    res = await client.post(f"{AUTH}/register", json={"email": email, "name": "Catalogue Seller", "password": PW})
    assert res.status_code == 201, res.text
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    uid = (await client.get(f"{AUTH}/me", headers=headers)).json()["id"]
    return headers, uid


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

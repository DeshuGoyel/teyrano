"""Listing bid-to-promote slice: paid placement + bid-weighted global ranking.

Proven here:
1. Only the listing's owner/agent can manage a promotion (stranger 403, missing 404).
2. Public global search ranks active promotions above organic results, ordered by
   bid ("jitni bid, utna rank"); within the same tier the caller's sort applies.
3. The bid amount is never leaked publicly — only the is_promoted badge is.
4. Cancelling a promotion removes the boost and the badge.
"""
import pytest
from httpx import AsyncClient
from sqlalchemy import select

from tests.conftest import TestSessionLocal
from app.models.property import Property

pytestmark = pytest.mark.asyncio


@pytest.fixture(autouse=True)
def _enable_demo_wallet(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "DEMO_MODE", True)

AUTH = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Sam Seller", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _topup(client: AsyncClient, hdr, credits=1000):
    """Promotion now charges workspace credits (1/day); fund the seller first."""
    r = await client.post("/api/v1/wallet/topup", headers=hdr, json={"credits": credits})
    assert r.status_code == 200, r.text
    return r.json()


async def _mk_listing(client, seller_hdr, price=500000):
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": "Promotable 2BHK", "address_line1": "1 Market Rd", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": price,
    })
    assert res.status_code == 201, res.text
    listing_id = res.json()["id"]

    # A listing is a draft until the home has verification evidence. This fixture
    # marks the property verified, then publishes through the gated endpoint, so
    # the search-order assertions below see it exactly as a real verified home.
    async with TestSessionLocal() as session:
        row = (
            await session.execute(select(Property).where(Property.id == prop.json()["id"]))
        ).scalar_one()
        row.is_verified = True
        await session.commit()
    published = await client.post(f"{LISTINGS}/{listing_id}/go-live", headers=seller_hdr)
    assert published.status_code == 200, published.text
    return listing_id


async def _search_order(client):
    res = await client.get(f"{LISTINGS}/", params={"page_size": 50})
    assert res.status_code == 200, res.text
    return res.json()["results"]


async def test_promote_requires_ownership(async_client: AsyncClient):
    seller = await _register(async_client, "promo.seller@secmail.io")
    stranger = await _register(async_client, "promo.stranger@secmail.io")
    listing_id = await _mk_listing(async_client, seller)
    await _topup(async_client, seller)

    # Stranger cannot place, read or cancel someone else's promotion.
    assert (await async_client.post(f"{LISTINGS}/{listing_id}/promote", headers=stranger,
                                    json={"bid_amount": 100, "days": 7})).status_code == 403
    assert (await async_client.get(f"{LISTINGS}/{listing_id}/promote", headers=stranger)).status_code == 403
    assert (await async_client.delete(f"{LISTINGS}/{listing_id}/promote", headers=stranger)).status_code == 403

    # A promotion on a non-existent listing is a 404.
    assert (await async_client.post(f"{LISTINGS}/does-not-exist-00000000/promote", headers=seller,
                                    json={"bid_amount": 100, "days": 7})).status_code == 404

    # Owner can promote; bid is visible only through the owner status endpoint.
    ok = await async_client.post(f"{LISTINGS}/{listing_id}/promote", headers=seller,
                                 json={"bid_amount": 250, "days": 3})
    assert ok.status_code == 200, ok.text
    assert ok.json()["is_promoted"] is True

    status_res = await async_client.get(f"{LISTINGS}/{listing_id}/promote", headers=seller)
    assert status_res.json()["bid"] == 250
    assert status_res.json()["is_promoted"] is True


async def test_search_ranks_by_bid_then_organic(async_client: AsyncClient):
    seller = await _register(async_client, "promo.ranking@secmail.io")
    await _topup(async_client, seller)
    l1 = await _mk_listing(async_client, seller)  # oldest
    l2 = await _mk_listing(async_client, seller)  # middle, organic only
    l3 = await _mk_listing(async_client, seller)  # newest

    await async_client.post(f"{LISTINGS}/{l1}/promote", headers=seller, json={"bid_amount": 100, "days": 7})
    await async_client.post(f"{LISTINGS}/{l3}/promote", headers=seller, json={"bid_amount": 300, "days": 7})

    results = await _search_order(async_client)
    ids = [r["id"] for r in results]

    # Active promotions first, ordered by bid desc (300 then 100); organic after.
    assert ids == [l3, l1, l2]

    by_id = {r["id"]: r for r in results}
    assert by_id[l3]["is_promoted"] is True
    assert by_id[l1]["is_promoted"] is True
    assert by_id[l2]["is_promoted"] is False
    # The bid amount must never be exposed on a public search result.
    assert all("promotion_bid" not in r for r in results)


async def test_cancel_removes_boost(async_client: AsyncClient):
    seller = await _register(async_client, "promo.cancel@secmail.io")
    await _topup(async_client, seller)
    a = await _mk_listing(async_client, seller)
    b = await _mk_listing(async_client, seller)

    await async_client.post(f"{LISTINGS}/{a}/promote", headers=seller, json={"bid_amount": 50, "days": 7})
    assert [r["id"] for r in await _search_order(async_client)] == [a, b]

    cancelled = await async_client.delete(f"{LISTINGS}/{a}/promote", headers=seller)
    assert cancelled.status_code == 200
    assert cancelled.json()["is_promoted"] is False

    # With no active bid, organic newest-first ordering resumes.
    assert [r["id"] for r in await _search_order(async_client)] == [b, a]

    info = await async_client.get(f"{LISTINGS}/{a}/promote", headers=seller)
    assert info.json()["bid"] == 0
    assert info.json()["is_promoted"] is False

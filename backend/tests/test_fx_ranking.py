"""Cross-currency ranking tests for the monetization surfaces.

The marketplace is multi-country, so a public search and a sealed bid board can
mix INR/USD/AED… Ranking by the raw stored number is wrong: 100,000 INR (~$1.2k)
would outrank 5,000 USD (~$5k), and a 5,000,000 INR bid (~$60k) would outrank a
100,000 USD bid (~$100k). These tests pin that ordering now uses a USD-equivalent
comparison while each amount is still returned in its own currency.
"""
import pytest
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from app.models.property import Property, Listing, ListingType, ListingStatus, PropertyType

pytestmark = pytest.mark.asyncio


@pytest.fixture(autouse=True)
def _enable_demo_wallet(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "DEMO_MODE", True)

AUTH = "/api/v1/auth"
LIS = "/api/v1/listings"
DEALS = "/api/v1/deals"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "FX User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _uid(client, headers) -> str:
    return (await client.get(f"{AUTH}/me", headers=headers)).json()["id"]


async def _make_listing(client, owner_headers, currency, asking_price) -> str:
    uid = await _uid(client, owner_headers)
    async with TestSessionLocal() as session:
        prop = Property(owner_id=uid, title="Villa", city="TestCity", property_type=PropertyType.VILLA)
        session.add(prop)
        await session.flush()
        listing = Listing(
            property_id=prop.id, seller_id=uid, listing_type=ListingType.SALE,
            asking_price=asking_price, currency=currency, status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        return listing.id


async def _promote(client, headers, listing_id, bid):
    res = await client.post(f"{LIS}/{listing_id}/promote", headers=headers, json={"bid_amount": bid, "days": 7})
    assert res.status_code == 200, res.text


async def _topup(client, headers, credits=1000):
    # Promotion now charges 1 credit/day (7 here); fund the seller's wallet.
    r = await client.post("/api/v1/wallet/topup", headers=headers, json={"credits": credits})
    assert r.status_code == 200, r.text


async def test_paid_placement_ranks_by_usd_equivalent(async_client: AsyncClient):
    inr = await _register(async_client, "fx.inr.seller@secmail.io")
    usd = await _register(async_client, "fx.usd.seller@secmail.io")

    l_inr = await _make_listing(async_client, inr, "INR", 8_000_000)
    l_usd = await _make_listing(async_client, usd, "USD", 900_000)

    await _topup(async_client, inr)
    await _topup(async_client, usd)

    # Raw INR bid (100000) is a larger NUMBER than the USD bid (5000), but in
    # USD terms 100,000 INR ≈ $1,200 < $5,000, so the USD listing must win.
    await _promote(async_client, inr, l_inr, 100_000)   # INR
    await _promote(async_client, usd, l_usd, 5_000)     # USD

    res = await async_client.get(f"{LIS}/")  # public search
    assert res.status_code == 200, res.text
    ids = [it["id"] for it in res.json()["results"]]
    assert ids == [l_usd, l_inr]


async def test_bid_board_ranks_by_usd_equivalent(async_client: AsyncClient):
    seller = await _register(async_client, "fx.seller@secmail.io")
    buyer_inr = await _register(async_client, "fx.buyer.inr@secmail.io")
    buyer_usd = await _register(async_client, "fx.buyer.usd@secmail.io")

    lid = await _make_listing(async_client, seller, "INR", 6_000_000)

    async def _offer(headers, amount, currency):
        r = await async_client.post(f"{DEALS}/offers", headers=headers, json={
            "listing_id": lid, "offer_amount": amount, "currency": currency,
        })
        assert r.status_code == 201, r.text
        return r.json()["id"]

    o_inr = await _offer(buyer_inr, 5_000_000, "INR")   # ~$60k raw-large number
    o_usd = await _offer(buyer_usd, 100_000, "USD")      # $100k real winner

    board = await async_client.get(f"{DEALS}/listings/{lid}/offers", headers=seller)
    assert board.status_code == 200, board.text
    body = board.json()
    assert body["best_offer_id"] == o_usd
    # amounts are still returned in their original currency, ordered by USD value
    assert [o["offer_amount"] for o in body["offers"]] == [100_000, 5_000_000]

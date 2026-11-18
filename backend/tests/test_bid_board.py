"""Ranked bid board (seller view of offers).

Proves:
1. The seller sees every offer on their listing ranked highest-bid-first, with
   correct total / highest_bid / best_offer_id summary.
2. Bids are sealed — a buyer who placed an offer still gets 403 on the board.
3. An empty listing yields a clean zero board (no fabricated "highest").
"""
from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
DEALS = "/api/v1/deals"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Bid User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _mk_listing(client, seller_hdr):
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": "Auction 3BHK", "address_line1": "5 Ring Rd", "city": "Hyderabad",
        "state_province": "TS", "postal_code": "500001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 3,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 500000,
    })
    assert res.status_code == 201, res.text
    await activate_listing_fixture(res.json()["id"])
    return res.json()["id"]


async def _offer(client, buyer_hdr, listing_id, amount):
    res = await client.post(f"{DEALS}/offers", headers=buyer_hdr, json={
        "listing_id": listing_id, "offer_amount": amount, "currency": "USD",
    })
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def test_bid_board_ranks_highest_first(async_client: AsyncClient):
    seller = await _register(async_client, "board.seller@secmail.io")
    b1 = await _register(async_client, "board.b1@secmail.io")
    b2 = await _register(async_client, "board.b2@secmail.io")
    b3 = await _register(async_client, "board.b3@secmail.io")

    listing_id = await _mk_listing(async_client, seller)
    o_low = await _offer(async_client, b1, listing_id, 480000)
    o_high = await _offer(async_client, b2, listing_id, 520000)
    o_tie = await _offer(async_client, b3, listing_id, 480000)

    res = await async_client.get(f"{DEALS}/listings/{listing_id}/offers", headers=seller)
    assert res.status_code == 200, res.text
    board = res.json()

    assert board["total_bids"] == 3
    assert board["highest_bid"] == 520000
    assert board["best_offer_id"] == o_high
    amounts = [o["offer_amount"] for o in board["offers"]]
    # Descending; the two equal bids sit together after the leader.
    assert amounts == [520000, 480000, 480000]
    assert board["offers"][0]["id"] == o_high
    assert {o["id"] for o in board["offers"]} == {o_low, o_high, o_tie}


async def test_bid_board_is_sealed_from_buyers(async_client: AsyncClient):
    seller = await _register(async_client, "seal.seller@secmail.io")
    buyer = await _register(async_client, "seal.buyer@secmail.io")
    listing_id = await _mk_listing(async_client, seller)
    await _offer(async_client, buyer, listing_id, 510000)

    # The buyer can see their own offer, but not the ranked board of others.
    assert (await async_client.get(f"{DEALS}/listings/{listing_id}/offers", headers=buyer)).status_code == 403

    # And a total stranger is likewise refused.
    stranger = await _register(async_client, "seal.stranger@secmail.io")
    assert (await async_client.get(f"{DEALS}/listings/{listing_id}/offers", headers=stranger)).status_code == 403

    # Seller is allowed.
    assert (await async_client.get(f"{DEALS}/listings/{listing_id}/offers", headers=seller)).status_code == 200


async def test_empty_bid_board_has_no_fabricated_leader(async_client: AsyncClient):
    seller = await _register(async_client, "empty.seller@secmail.io")
    listing_id = await _mk_listing(async_client, seller)

    res = await async_client.get(f"{DEALS}/listings/{listing_id}/offers", headers=seller)
    assert res.status_code == 200, res.text
    board = res.json()
    assert board["total_bids"] == 0
    assert board["highest_bid"] is None
    assert board["best_offer_id"] is None
    assert board["offers"] == []

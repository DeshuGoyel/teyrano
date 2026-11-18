"""Deal Room stage-transition integrity.

Before this slice any deal-room party could PUT an arbitrary stage and the room
jumped straight there — a buyer could mark a deal POSSESSION or COMPLETED without
earning the steps, regress a closed deal, or reopen a cancelled one. The endpoint
now validates every transition server-side. Proven here:

- forward-only, single-step along the pipeline (no skipping ahead, no regressing);
- DISPUTED / CANCELLED are reachable from an active stage; a dispute can only be
  cancelled (never silently resumed to a forward stage);
- COMPLETED / CANCELLED are terminal;
- the whole happy path can still be walked step by step.
"""
from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

BASE = "/api/v1/auth"
LISTINGS = "/api/v1/listings"
PROPERTIES = "/api/v1/properties"
DEALS = "/api/v1/deals"
PW = "StrongPass123!"


async def _register(client, email):
    res = await client.post(f"{BASE}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Party", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _open_room(client, seller, buyer, tag):
    prop = await client.post(f"{PROPERTIES}/", headers=seller, json={
        "title": "Integrity Flat", "address_line1": "1 Test Rd", "city": "Mumbai",
        "state_province": "MH", "postal_code": "400001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    listing = await client.post(f"{LISTINGS}/", headers=seller, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 250000,
    })
    assert listing.status_code == 201, listing.text
    listing_id = listing.json()["id"]
    await activate_listing_fixture(listing_id)
    offer = await client.post(f"{DEALS}/offers", headers=buyer, json={
        "listing_id": listing_id, "offer_amount": 240000,
    })
    assert offer.status_code == 201, offer.text
    offer_id = offer.json()["id"]
    await client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=seller)
    room = await client.post(f"{DEALS}/rooms", headers=buyer, json={
        "listing_id": listing_id, "offer_id": offer_id,
    })
    assert room.status_code == 201, room.text
    return room.json()["id"]


async def _stage(client, hdr, room_id, stage):
    return await client.put(f"{DEALS}/rooms/{room_id}/stage", headers=hdr, params={"stage": stage})


async def test_cannot_skip_to_a_later_stage(async_client: AsyncClient):
    seller = await _register(async_client, "si.seller@secmail.io")
    buyer = await _register(async_client, "si.buyer@secmail.io")
    room_id = await _open_room(async_client, seller, buyer, "skip")

    # A freshly opened room is at offer_submitted. Jumping to possession/
    # completed (skipping the pipeline) is rejected.
    assert (await _stage(async_client, buyer, room_id, "possession")).status_code == 409
    assert (await _stage(async_client, buyer, room_id, "completed")).status_code == 409
    # Moving backwards is rejected too.
    ok = await _stage(async_client, buyer, room_id, "earnest_money")
    assert ok.status_code == 200
    assert (await _stage(async_client, buyer, room_id, "offer_submitted")).status_code == 409


async def test_happy_path_walks_step_by_step(async_client: AsyncClient):
    seller = await _register(async_client, "si2.seller@secmail.io")
    buyer = await _register(async_client, "si2.buyer@secmail.io")
    room_id = await _open_room(async_client, seller, buyer, "walk")

    for stage in ["earnest_money", "legal_verification", "loan_processing",
                  "registration", "possession", "completed"]:
        res = await _stage(async_client, buyer, room_id, stage)
        assert res.status_code == 200, f"{stage}: {res.text}"
        assert res.json()["current_stage"] == stage

    # COMPLETED is terminal — no further change (not even to cancelled).
    assert (await _stage(async_client, buyer, room_id, "cancelled")).status_code == 409


async def test_dispute_and_cancel_are_exceptions(async_client: AsyncClient):
    seller = await _register(async_client, "si3.seller@secmail.io")
    buyer = await _register(async_client, "si3.buyer@secmail.io")
    room_id = await _open_room(async_client, seller, buyer, "dispute")

    # Dispute raised from an active stage.
    assert (await _stage(async_client, buyer, room_id, "disputed")).status_code == 200
    # From a dispute you may NOT resume forward (that would skip the path).
    assert (await _stage(async_client, buyer, room_id, "completed")).status_code == 409
    assert (await _stage(async_client, buyer, room_id, "earnest_money")).status_code == 409
    # ...but you can always cancel.
    cancelled = await _stage(async_client, buyer, room_id, "cancelled")
    assert cancelled.status_code == 200 and cancelled.json()["current_stage"] == "cancelled"
    # Cancelled is terminal.
    assert (await _stage(async_client, buyer, room_id, "earnest_money")).status_code == 409


async def test_cancel_from_active_stage(async_client: AsyncClient):
    seller = await _register(async_client, "si4.seller@secmail.io")
    buyer = await _register(async_client, "si4.buyer@secmail.io")
    room_id = await _open_room(async_client, seller, buyer, "cancel")

    res = await _stage(async_client, buyer, room_id, "cancelled")
    assert res.status_code == 200
    assert res.json()["current_stage"] == "cancelled"

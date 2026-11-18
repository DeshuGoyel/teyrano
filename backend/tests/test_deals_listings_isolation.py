"""Party-scoped isolation tests for offers, Deal Rooms, and listings.

Deals deliberately bridge two workspaces (buyer side vs seller side), so the
boundary here is transaction-party membership, not workspace_id filtering:
bystanders must not read confidential rooms (403), must not respond to foreign
offers, and must not be able to publish on someone else's property. Inquiries
must land in the listing owner's real workspace — never the old fabricated
`workspace_id="default"` / `stage_id="new_inquiry"` rows.
"""
from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

BASE = "/api/v1/auth"
LISTINGS = "/api/v1/listings"
PROPERTIES = "/api/v1/properties"
DEALS = "/api/v1/deals"
CRM = "/api/v1/crm"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{BASE}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Party User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _mk_listing(client, seller_hdr):
    """Seller creates a property + active listing; returns listing id."""
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": "Sea View 2BHK", "address_line1": "1 Marine Drive", "city": "Mumbai",
        "state_province": "MH", "postal_code": "400001", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 250000,
    })
    assert res.status_code == 201, res.text
    await activate_listing_fixture(res.json()["id"])
    return res.json()["id"]


async def _mk_offer(client, buyer_hdr, listing_id):
    res = await client.post(f"{DEALS}/offers", headers=buyer_hdr, json={
        "listing_id": listing_id, "offer_amount": 240000, "conditions": ["subject-to finance"],
    })
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def test_offer_parties_only_stranger_403(async_client: AsyncClient):
    seller = await _register(async_client, "dl.seller1@secmail.io")
    buyer = await _register(async_client, "dl.buyer1@secmail.io")
    stranger = await _register(async_client, "dl.stranger1@secmail.io")

    listing_id = await _mk_listing(async_client, seller)
    offer_id = await _mk_offer(async_client, buyer, listing_id)

    # Stranger cannot read, respond, or counter a foreign offer.
    assert (await async_client.get(f"{DEALS}/offers/{offer_id}", headers=stranger)).status_code == 403
    assert (await async_client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=stranger)).status_code == 403
    assert (await async_client.post(f"{DEALS}/offers/{offer_id}/counter", headers=stranger,
                                    json={"offer_amount": 100})).status_code == 403

    # The buyer themself cannot accept their own offer (seller side only).
    assert (await async_client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=buyer)).status_code == 403

    # Seller accepts → parties can read it.
    accepted = await async_client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=seller)
    assert accepted.status_code == 200
    assert accepted.json()["status"] == "accepted"
    assert (await async_client.get(f"{DEALS}/offers/{offer_id}", headers=buyer)).status_code == 200


async def test_seller_cannot_offer_on_own_listing(async_client: AsyncClient):
    seller = await _register(async_client, "dl.seller2@secmail.io")
    listing_id = await _mk_listing(async_client, seller)
    res = await async_client.post(f"{DEALS}/offers", headers=seller, json={
        "listing_id": listing_id, "offer_amount": 200000,
    })
    assert res.status_code == 400


async def test_deal_room_requires_accepted_offer_and_party(async_client: AsyncClient):
    seller = await _register(async_client, "dl.seller3@secmail.io")
    buyer = await _register(async_client, "dl.buyer3@secmail.io")
    stranger = await _register(async_client, "dl.stranger3@secmail.io")

    listing_id = await _mk_listing(async_client, seller)
    offer_id = await _mk_offer(async_client, buyer, listing_id)

    # Room on a still-pending offer → 409.
    res = await async_client.post(f"{DEALS}/rooms", headers=buyer,
                                  json={"listing_id": listing_id, "offer_id": offer_id})
    assert res.status_code == 409

    # Stranger tries to open a room on someone else's transaction → 403.
    await async_client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=seller)
    res = await async_client.post(f"{DEALS}/rooms", headers=stranger,
                                  json={"listing_id": listing_id, "offer_id": offer_id})
    assert res.status_code == 403

    # Buyer opens the room; milestones seeded; stranger fully locked out.
    room = await async_client.post(f"{DEALS}/rooms", headers=buyer,
                                   json={"listing_id": listing_id, "offer_id": offer_id})
    assert room.status_code == 201, room.text
    room_id = room.json()["id"]

    detail = await async_client.get(f"{DEALS}/rooms/{room_id}", headers=buyer)
    assert detail.status_code == 200
    assert len(detail.json()["milestones"]) == 7

    assert (await async_client.get(f"{DEALS}/rooms/{room_id}", headers=stranger)).status_code == 403
    assert (await async_client.post(f"{DEALS}/rooms/{room_id}/messages", headers=stranger,
                                    json={"content": "sneak"})).status_code == 403
    assert (await async_client.post(f"{DEALS}/rooms/{room_id}/documents", headers=stranger,
                                    json={"document_type": "contract", "file_url": "http://x/y",
                                          "file_name": "y.pdf"})).status_code == 403
    assert (await async_client.put(f"{DEALS}/rooms/{room_id}/stage?stage=earnest_money",
                                   headers=stranger)).status_code == 403

    # Room is invisible in a stranger's listing.
    rooms = await async_client.get(f"{DEALS}/rooms", headers=stranger)
    assert all(r["id"] != room_id for r in rooms.json())

    # Seller (a party) can post and advance the deal.
    assert (await async_client.post(f"{DEALS}/rooms/{room_id}/messages", headers=seller,
                                    json={"content": "welcome"})).status_code == 201
    advanced = await async_client.put(f"{DEALS}/rooms/{room_id}/stage?stage=earnest_money", headers=seller)
    assert advanced.status_code == 200
    assert advanced.json()["current_stage"] == "earnest_money"


async def test_publishing_listing_on_foreign_property_403(async_client: AsyncClient):
    owner = await _register(async_client, "dl.owner4@secmail.io")
    thief = await _register(async_client, "dl.thief4@secmail.io")

    prop = await async_client.post(f"{PROPERTIES}/", headers=owner, json={
        "title": "Owned Villa", "address_line1": "7 Hill Road", "city": "Pune",
        "state_province": "MH", "postal_code": "411001", "country_code": "IN",
        "property_type": "villa",
    })
    prop_id = prop.json()["id"]

    res = await async_client.post(f"{LISTINGS}/", headers=thief, json={
        "property_id": prop_id, "listing_type": "sale", "asking_price": 999999,
    })
    assert res.status_code == 403

    # Owner publishes legitimately — health score stays honest (no 85.0 fabric).
    ok = await async_client.post(f"{LISTINGS}/", headers=owner, json={
        "property_id": prop_id, "listing_type": "sale", "asking_price": 999999,
    })
    assert ok.status_code == 201, ok.text
    assert ok.json()["listing_health_score"] == 0


async def test_inquiry_lands_in_seller_workspace_not_strangers(async_client: AsyncClient):
    seller = await _register(async_client, "dl.seller5@secmail.io")
    buyer = await _register(async_client, "dl.buyer5@secmail.io")
    other = await _register(async_client, "dl.other5@secmail.io")

    listing_id = await _mk_listing(async_client, seller)

    res = await async_client.post(f"{LISTINGS}/{listing_id}/inquire?notes=Site+visit+please", headers=buyer)
    assert res.status_code == 201, res.text
    lead_id = res.json()["lead_id"]

    # Seller's own CRM sees the inquiry, routed into a real workspace/stage.
    listed = await async_client.get(f"{CRM}/leads", headers=seller)
    assert listed.status_code == 200
    seller_leads = [l for l in listed.json() if l["id"] == lead_id]
    assert len(seller_leads) == 1
    lead = seller_leads[0]
    assert lead["workspace_id"] != "default"
    assert lead["stage_id"] and lead["stage_id"] != "new_inquiry"
    assert lead["ai_score"] == 0.0 and lead["is_hot"] is False

    # The buyer (whose email the lead carries) must NOT see it in their CRM.
    buyer_leads = await async_client.get(f"{CRM}/leads", headers=buyer)
    assert all(l["id"] != lead_id for l in buyer_leads.json())

    # Nor any other tenant.
    assert (await async_client.get(f"{CRM}/leads/{lead_id}", headers=other)).status_code == 404

    # Self-inquiry on one's own listing is rejected.
    own = await async_client.post(f"{LISTINGS}/{listing_id}/inquire", headers=seller)
    assert own.status_code == 400

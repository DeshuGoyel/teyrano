"""The full transaction journey, exercised through the real endpoints in order.

Where the isolation tests (test_deals_listings_isolation, test_agent_economy)
prove each boundary in isolation, this proves the *chain*: one buyer and one
agent-seller walk inquiry -> CRM lead -> site visit -> offer -> accepted ->
deal room -> message -> co-broke accept -> review, and every state the next
step depends on was actually written by the previous one. Authorization is
object-derived throughout: a stranger's token must never move the chain
(404/403 through workspace/party membership, not just "is logged in").
"""
import uuid

from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

BASE = "/api/v1/auth"
LISTINGS = "/api/v1/listings"
PROPERTIES = "/api/v1/properties"
DEALS = "/api/v1/deals"
CRM = "/api/v1/crm"
AGENTS = "/api/v1/agents"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str, name: str = "Journey User"):
    res = await client.post(f"{BASE}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _agent_profile(client, hdr, display_name: str) -> str:
    res = await client.post(f"{AGENTS}/profile", headers=hdr, json={
        "display_name": display_name, "license_country": "AE",
        "service_areas": ["Dubai"], "experience_years": 5,
    })
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def _mk_listing(client, seller_hdr) -> str:
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": "Marina 2-bed", "address_line1": "Palm Blvd 1", "city": "Dubai",
        "state_province": "DU", "postal_code": "00000", "country_code": "AE",
        "property_type": "apartment", "bedrooms": 2,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale",
        "asking_price": 2400000, "currency": "AED",
    })
    assert res.status_code == 201, res.text
    await activate_listing_fixture(res.json()["id"])
    return res.json()["id"]


async def test_full_transaction_journey(async_client: AsyncClient):
    tag = uuid.uuid4().hex[:8]
    seller = await _register(async_client, f"j.seller.{tag}@secmail.io", "Listing Agent")
    buyer = await _register(async_client, f"j.buyer.{tag}@secmail.io", "NRI Buyer")
    cobroker = await _register(async_client, f"j.cobroker.{tag}@secmail.io", "Co-broker")
    stranger = await _register(async_client, f"j.stranger.{tag}@secmail.io", "Bystander")

    # The seller is also the listing agent: one profile, so the co-broke and the
    # review legs attach to a real storefront.
    seller_agent_id = await _agent_profile(async_client, seller, "Priya (Listing Agent)")
    cobroker_agent_id = await _agent_profile(async_client, cobroker, "Omar (Co-broker)")

    listing_id = await _mk_listing(async_client, seller)

    # --- inquiry creates the CRM lead in the SELLER's workspace, not the buyer's ---
    inq = await async_client.post(f"{LISTINGS}/{listing_id}/inquire?notes=Want+a+Marina+view", headers=buyer)
    assert inq.status_code == 201, inq.text
    lead_id = inq.json()["lead_id"]

    leads = await async_client.get(f"{CRM}/leads", headers=seller)
    assert any(l["id"] == lead_id for l in leads.json())

    # --- the agent books a site visit on that lead (POST /crm/site-visits) ---
    visit = await async_client.post(f"{CRM}/site-visits", headers=seller, json={
        "lead_id": lead_id, "scheduled_at": "2026-12-01T10:00:00+00:00",
    })
    assert visit.status_code == 201, visit.text
    assert visit.json()["status"] == "scheduled"

    # A stranger's token cannot book a visit on a foreign lead: the lead is not
    # in their workspace, so it does not exist for them.
    refused = await async_client.post(f"{CRM}/site-visits", headers=stranger, json={
        "lead_id": lead_id, "scheduled_at": "2026-12-01T10:00:00+00:00",
    })
    assert refused.status_code == 404

    # --- offer -> acceptance -> deal room ---
    offer = await async_client.post(f"{DEALS}/offers", headers=buyer, json={
        "listing_id": listing_id, "offer_amount": 2350000, "currency": "AED",
    })
    assert offer.status_code == 201, offer.text
    offer_id = offer.json()["id"]

    accept = await async_client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=seller)
    assert accept.status_code == 200, accept.text

    room = await async_client.post(f"{DEALS}/rooms", headers=buyer, json={
        "listing_id": listing_id, "offer_id": offer_id,
    })
    assert room.status_code == 201, room.text
    room_id = room.json()["id"]

    # The listing agent is brought into the room as a named party (the real
    # participants route), so the co-broke/review legs below attach to someone
    # the transaction actually involves.
    me = await async_client.get(f"{BASE}/me", headers=seller)
    assert me.status_code == 200
    seller_id = me.json()["id"]
    add = await async_client.post(f"{DEALS}/rooms/{room_id}/participants", headers=seller, json={
        "user_id": seller_id, "role": "seller_agent",
    })
    assert add.status_code == 201, add.text

    # --- messaging: a party posts, and the thread read back through the room
    # detail carries the message with honest provenance (no model ran) ---
    sent = await async_client.post(f"{DEALS}/rooms/{room_id}/messages", headers=buyer,
                                   json={"content": "When can we do the title search?"})
    assert sent.status_code == 201, sent.text

    detail = await async_client.get(f"{DEALS}/rooms/{room_id}", headers=seller)
    assert detail.status_code == 200
    thread = detail.json()["messages"]
    assert any(m["content"] == "When can we do the title search?" and m["is_ai_generated"] is False
               for m in thread)

    # --- co-broke: the listing agent proposes 60/40; only the named co-broker
    # can accept, and the complement is booked server-side ---
    proposed = await async_client.post(f"{AGENTS}/co-broke", headers=seller, json={
        "listing_id": listing_id, "co_broker_agent_id": cobroker_agent_id,
        "split_pct": 60.0, "lead_id": lead_id,
    })
    assert proposed.status_code == 201, proposed.text
    cobroke_id = proposed.json()["id"]
    assert proposed.json()["split_co_broker_pct"] == 40.0

    wrong_agent = await async_client.post(f"{AGENTS}/co-broke/{cobroke_id}/accept", headers=buyer)
    assert wrong_agent.status_code in (400, 403, 404)  # no profile, or not the named co-broker

    agreed = await async_client.post(f"{AGENTS}/co-broke/{cobroke_id}/accept", headers=cobroker)
    assert agreed.status_code == 200, agreed.text
    assert agreed.json()["status"] == "accepted"

    # --- review on the cited transaction: the storefront rating is derived,
    # and a mid-deal room does not certify the review ---
    review = await async_client.post(f"{AGENTS}/{seller_agent_id}/reviews", headers=buyer, json={
        "deal_room_id": room_id, "role_of_reviewer": "buyer", "rating": 4.5,
        "review_text": "Clear about what was and was not verified.",
    })
    assert review.status_code == 201, review.text
    assert review.json()["is_verified_deal"] is False  # room is not COMPLETED

    storefront = await async_client.get(f"{AGENTS}/{seller_agent_id}")
    assert storefront.status_code == 200
    assert storefront.json()["rating"] == 4.5
    assert storefront.json()["review_count"] == 1

    # The outsider never touched the chain: their deal list has no such room.
    rooms = await async_client.get(f"{DEALS}/rooms", headers=stranger)
    assert all(r["id"] != room_id for r in rooms.json())


async def test_review_from_non_party_is_refused(async_client: AsyncClient):
    """The review leg's honesty boundary: citing someone else's deal room as
    your own transaction evidence is a 403, not a badge."""
    tag = uuid.uuid4().hex[:8]
    seller = await _register(async_client, f"j2.seller.{tag}@secmail.io")
    buyer = await _register(async_client, f"j2.buyer.{tag}@secmail.io")
    passer = await _register(async_client, f"j2.passer.{tag}@secmail.io")

    agent_id = await _agent_profile(async_client, seller, "Agent Seller")
    listing_id = await _mk_listing(async_client, seller)
    offer = await async_client.post(f"{DEALS}/offers", headers=buyer, json={
        "listing_id": listing_id, "offer_amount": 100000, "currency": "AED",
    })
    offer_id = offer.json()["id"]
    await async_client.put(f"{DEALS}/offers/{offer_id}/respond?accept=true", headers=seller)
    room = await async_client.post(f"{DEALS}/rooms", headers=buyer, json={
        "listing_id": listing_id, "offer_id": offer_id,
    })
    room_id = room.json()["id"]

    res = await async_client.post(f"{AGENTS}/{agent_id}/reviews", headers=passer, json={
        "deal_room_id": room_id, "rating": 5.0,
    })
    assert res.status_code == 403

"""The conversational agent endpoints must actually work, not just exist.

Two latent 500s lived here: the property-search branch iterated over converted
``ListingResponse`` objects (which have no ``.property``) and then fed ``Listing``
rows into ``PropertyResponse``, and the conversation list serialized ``title`` /
``is_active`` fields that have no columns on ``ai_conversations``.
"""

import pytest
from httpx import AsyncClient

from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
AI = "/api/v1/ai"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str, name: str = "AI Buyer"):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    uid = (await client.get(f"{AUTH}/me", headers=headers)).json()["id"]
    return headers, uid


async def _seed_listing(owner_id: str) -> str:
    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=owner_id,
            title="Lakeview Residences 3BHK",
            city="Gurugram",
            property_type=PropertyType.APARTMENT,
            bedrooms=3,
            bathrooms=2,
            carpet_area_sqft=1650.0,
            rera_id="RERA-HR-7788",
        )
        session.add(prop)
        await session.flush()
        listing = Listing(
            property_id=prop.id,
            seller_id=owner_id,
            listing_type=ListingType.SALE,
            asking_price=18_500_000.0,
            currency="INR",
            status=ListingStatus.ACTIVE,
        )
        session.add(listing)
        await session.commit()
        return listing.id


async def test_property_search_chat_returns_real_listing_briefs(async_client: AsyncClient):
    seller_headers, seller_id = await _register(async_client, "ai.seller@secmail.io", "AI Seller")
    listing_id = await _seed_listing(seller_id)

    buyer_headers, _ = await _register(async_client, "ai.buyer@secmail.io", "AI Buyer")
    res = await async_client.post(
        f"{AI}/chat",
        json={"content": "Gurugram mein 3BHK apartment dikhao"},
        headers=buyer_headers,
    )
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["intent_detected"] == "property_search"
    assert body["conversation_id"]

    listings = body["listings_suggested"]
    assert listings, "an active listing should be suggested"
    suggested = next(item for item in listings if item["id"] == listing_id)
    assert suggested["property"]["title"] == "Lakeview Residences 3BHK"
    assert suggested["property"]["bedrooms"] == 3
    assert suggested["asking_price"] == 18_500_000.0

    properties = body["properties_suggested"]
    assert [p["title"] for p in properties] == ["Lakeview Residences 3BHK"]


async def test_conversation_list_serializes_and_counts_messages(async_client: AsyncClient):
    headers, _ = await _register(async_client, "ai.history@secmail.io")

    chat_res = await async_client.post(
        f"{AI}/chat", json={"content": "Hello, what can you help with?"}, headers=headers
    )
    assert chat_res.status_code == 200, chat_res.text
    conversation_id = chat_res.json()["conversation_id"]

    res = await async_client.get(f"{AI}/conversations", headers=headers)
    assert res.status_code == 200, res.text
    conversations = {c["id"]: c for c in res.json()}
    assert conversation_id in conversations
    conversation = conversations[conversation_id]
    assert conversation["messages_count"] == 2  # one user turn + one assistant turn


async def test_conversation_id_from_another_user_is_not_hijacked(async_client: AsyncClient):
    owner_headers, _ = await _register(async_client, "ai.owner.conv@secmail.io")
    owner_chat = await async_client.post(
        f"{AI}/chat", json={"content": "Looking for a villa"}, headers=owner_headers
    )
    owner_conversation = owner_chat.json()["conversation_id"]

    intruder_headers, _ = await _register(async_client, "ai.intruder@secmail.io")
    res = await async_client.post(
        f"{AI}/chat",
        json={"content": "Append to someone else's thread", "conversation_id": owner_conversation},
        headers=intruder_headers,
    )
    assert res.status_code == 200, res.text
    assert res.json()["conversation_id"] != owner_conversation

    owner_thread = await async_client.get(f"{AI}/conversations", headers=owner_headers)
    messages = {c["id"]: c["messages_count"] for c in owner_thread.json()}
    assert messages[owner_conversation] == 2, "foreign message must not land in the owner's thread"

"""/ai/chat answers from a keyword-matched template, so it must say so - and keep
saying it after a reload.

The reply used to open with "Maine aapki query '<text>' ke hisaab se N active
listings match ki hain" while the query filtered nothing at all: the code took the
three healthiest ACTIVE rows of the catalogue. Nothing recorded provenance either,
so a stored template and a real model answer looked identical in the history -
which is how a canned paragraph starts being read as an AI answer
(`.qoder/rules/ai-honesty.md`, invariants 3 and 7).

Proven here:
1. The response names what ran (``ai_generated`` / ``generated_by``), states that
   the listings were not filtered by the asker's words, and the assistant row
   stores the same flag rather than leaving it to the POST payload.
2. A row stored before provenance tracking stays NULL. It is never reported as
   False (we do not know) and never as an AI answer.
3. The transcript endpoint returns the stored provenance, so a label survives a
   reload, and it is scoped: another user's conversation is a 404 that also
   confirms nothing about the id.
4. A property-shaped question never claims a match it did not perform, and an
   empty catalogue is reported as empty instead of attaching cards.
"""
import uuid

import pytest
from httpx import AsyncClient

import app.services.llm_adapter as adapters
from app.core.config import settings
from app.models.agent_profile import AIConversation, AIConversationMessage
from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
AI = "/api/v1/ai"
PW = "StrongPass123!"

# The reply is Hinglish, so the tests anchor on these markers rather than on a
# whole sentence that copy edits are free to reflow.
NO_MODEL_MARKER = "koi language model call nahi hua"
NO_FILTER_MARKER = "Aapke shabdon se filter nahi hua"
OLD_MATCH_CLAIM = "ke hisaab se"


async def _register(client: AsyncClient, email: str, name: str = "Asker"):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    uid = (await client.get(f"{AUTH}/me", headers=headers)).json()["id"]
    return headers, uid


async def _seed_active_listing(owner_id: str, health: float = 0.0) -> str:
    async with TestSessionLocal() as session:
        prop = Property(
            owner_id=owner_id,
            title=f"Lakeview Residences {uuid.uuid4().hex[:4]}",
            city="Gurugram",
            property_type=PropertyType.APARTMENT,
            bedrooms=3,
            bathrooms=2,
            carpet_area_sqft=1650.0,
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
            listing_health_score=health,
        )
        session.add(listing)
        await session.commit()
        return listing.id


async def _rows(conversation_id: str):
    async with TestSessionLocal() as session:
        return (
            await session.execute(
                AIConversationMessage.__table__.select().where(
                    AIConversationMessage.conversation_id == conversation_id
                )
            )
        ).all()


def _keys(rows) -> set:
    """(id, role, provenance) of stored rows - comparable across two reads."""
    return {(r.id, r.role, r.ai_generated) for r in rows}


async def test_chat_declares_that_no_model_ran(async_client: AsyncClient):
    headers, _ = await _register(async_client, "prov.chat@secmail.io")
    res = await async_client.post(f"{AI}/chat", json={"content": "Hello, what can you help with?"}, headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["ai_generated"] is False
    assert body["generated_by"] == "template"
    assert NO_MODEL_MARKER in body["response"]
    # The handler passed `mode` to a response model that had no such field, so the
    # conversation's mode was silently dropped on the wire.
    assert body["mode"] == "general"


async def test_provenance_is_stored_not_just_returned(async_client: AsyncClient):
    headers, _ = await _register(async_client, "prov.store@secmail.io")
    chat = await async_client.post(f"{AI}/chat", json={"content": "Dubai villa price?"}, headers=headers)
    conversation_id = chat.json()["conversation_id"]

    rows = {r.role: r for r in await _rows(conversation_id)}
    assert set(rows) == {"user", "assistant"}
    assert rows["assistant"].ai_generated is False, (
        "the stored row is the only copy that survives a reload"
    )
    assert rows["assistant"].model_used is None, "no model was called, so no model is recorded"


async def test_transcript_survives_a_reload_with_its_label(async_client: AsyncClient):
    headers, _ = await _register(async_client, "prov.reload@secmail.io")
    chat = await async_client.post(f"{AI}/chat", json={"content": "3BHK in Gurugram"}, headers=headers)
    conversation_id = chat.json()["conversation_id"]

    res = await async_client.get(f"{AI}/conversations/{conversation_id}/messages", headers=headers)
    assert res.status_code == 200, res.text
    messages = res.json()
    assert [m["role"] for m in messages] == ["user", "assistant"]
    assert messages[1]["ai_generated"] is False
    assert NO_MODEL_MARKER in messages[1]["content"]
    assert messages[0]["ai_generated"] is None, "a user turn is not model output at all"


async def test_a_row_stored_before_tracking_stays_unknown(async_client: AsyncClient):
    """NULL means "we do not know", so the API must not report it as False."""
    headers, uid = await _register(async_client, "prov.legacy@secmail.io")
    async with TestSessionLocal() as session:
        conv = AIConversation(user_id=uid, context={})
        session.add(conv)
        await session.flush()
        session.add(
            AIConversationMessage(
                conversation_id=conv.id, role="assistant", content="legacy answer", ai_generated=None
            )
        )
        await session.commit()
        conversation_id = conv.id

    res = await async_client.get(f"{AI}/conversations/{conversation_id}/messages", headers=headers)
    assert res.status_code == 200, res.text
    assert res.json()[0]["ai_generated"] is None


async def test_another_users_conversation_is_not_readable(async_client: AsyncClient):
    owner_headers, _ = await _register(async_client, "prov.owner@secmail.io")
    chat = await async_client.post(f"{AI}/chat", json={"content": "Mumbai 2BHK"}, headers=owner_headers)
    conversation_id = chat.json()["conversation_id"]

    intruder_headers, _ = await _register(async_client, "prov.intruder@secmail.io")
    res = await async_client.get(f"{AI}/conversations/{conversation_id}/messages", headers=intruder_headers)
    assert res.status_code == 404, res.text

    before = _keys(await _rows(conversation_id))
    await async_client.post(
        f"{AI}/chat",
        json={"content": "Append here", "conversation_id": conversation_id},
        headers=intruder_headers,
    )
    assert _keys(await _rows(conversation_id)) == before, "a refused read must not write into the thread"


async def test_search_reply_does_not_claim_a_match_it_did_not_make(async_client: AsyncClient):
    seller_headers, seller_id = await _register(async_client, "prov.seller@secmail.io", "Seller")
    await _seed_active_listing(seller_id, health=0.9)

    headers, _ = await _register(async_client, "prov.asker@secmail.io")
    res = await async_client.post(
        f"{AI}/chat", json={"content": "Show me a 1BHK studio in Chennai"}, headers=headers
    )
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["intent_detected"] == "property_search"
    assert body["listings_filtered_by_query"] is False
    # The matcher ignored "1BHK" and "Chennai" and returned the healthiest ACTIVE
    # rows of the catalogue; the text has to admit that instead of reporting a match.
    assert NO_FILTER_MARKER in body["response"]
    assert OLD_MATCH_CLAIM not in body["response"]


async def test_empty_catalogue_is_reported_as_empty(async_client: AsyncClient):
    """An empty result is not an error, and it must not be dressed as a search hit."""
    headers, _ = await _register(async_client, "prov.empty@secmail.io")
    res = await async_client.post(f"{AI}/chat", json={"content": "Any 3BHK in Pune?"}, headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["intent_detected"] == "property_search"
    assert not body["listings_suggested"]
    assert "koi ACTIVE listing record nahi hai" in body["response"]


# ---- a live provider really is wired in, and degrades honestly -------------

MODEL_ANSWER = "Gurugram inventory ranges widely; check each card's verification level."


@pytest.mark.asyncio
async def test_live_provider_answer_is_stored_as_model_generated(
    async_client: AsyncClient, monkeypatch
):
    """When a live provider answers, the reply is genuinely model-generated, so both
    the wire response and the stored row must say so and name the model."""
    monkeypatch.setattr(adapters.llm_adapter, "provider", "openai")
    monkeypatch.setattr(adapters.llm_adapter, "openai_key", "sk-test")

    async def fake_post(url, **kwargs):
        return {"choices": [{"message": {"content": MODEL_ANSWER}}]}

    monkeypatch.setattr(adapters, "_post_json", fake_post)

    headers, _ = await _register(async_client, "prov.live@secmail.io")
    res = await async_client.post(f"{AI}/chat", json={"content": "3BHK in Gurugram"}, headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["ai_generated"] is True
    assert body["generated_by"] == "model"
    assert body["model_used"] == settings.OPENAI_CHAT_MODEL
    assert body["response"] == MODEL_ANSWER
    # A model still did not filter by the asker's words, so the flag stays honest.
    assert body["listings_filtered_by_query"] is False
    assert NO_MODEL_MARKER not in body["response"]

    rows = {r.role: r for r in await _rows(body["conversation_id"])}
    assert rows["assistant"].ai_generated is True
    assert rows["assistant"].model_used == settings.OPENAI_CHAT_MODEL


@pytest.mark.asyncio
async def test_provider_failure_falls_back_to_template_without_lying(
    async_client: AsyncClient, monkeypatch
):
    """A live provider that raises (missing key, no balance, empty completion) keeps
    the keyword template and stays labelled ai_generated=False - never a fake AI
    answer, and never a crash."""
    monkeypatch.setattr(adapters.llm_adapter, "provider", "openai")
    monkeypatch.setattr(adapters.llm_adapter, "openai_key", "sk-test")

    async def boom(url, **kwargs):
        raise RuntimeError("NOT_ENOUGH_BALANCE")

    monkeypatch.setattr(adapters, "_post_json", boom)

    headers, _ = await _register(async_client, "prov.fallback@secmail.io")
    res = await async_client.post(f"{AI}/chat", json={"content": "3BHK in Gurugram"}, headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()

    assert body["ai_generated"] is False
    assert body["generated_by"] == "template"
    assert body["model_used"] is None
    assert NO_MODEL_MARKER in body["response"]

    rows = {r.role: r for r in await _rows(body["conversation_id"])}
    assert rows["assistant"].ai_generated is False
    assert rows["assistant"].model_used is None

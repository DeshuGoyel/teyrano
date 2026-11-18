"""AI-agent slice: conversation-hijack IDOR fix + approval-gated actions.

Two guarantees are proven here:
1. A client can no longer append messages into another user's AI thread by
   passing a foreign conversation_id to /ai/chat.
2. The agent can PROPOSE an action but nothing takes effect until a human
   approves it — approve executes (creating the real CRM lead in the seller's
   workspace and bumping the listing's inquiry count), reject does nothing, and
   no one but the owner can decide an action.
"""
from tests.listing_fixtures import activate_listing_fixture
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
AI = "/api/v1/ai"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
CRM = "/api/v1/crm"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Alex Trader", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _mk_listing(client, seller_hdr):
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": "Skyline 3BHK", "address_line1": "9 Cyber City", "city": "Gurugram",
        "state_province": "HR", "postal_code": "122002", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 3,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 450000,
    })
    assert res.status_code == 201, res.text
    await activate_listing_fixture(res.json()["id"])
    return res.json()["id"]


async def test_chat_cannot_hijack_foreign_conversation(async_client: AsyncClient):
    a = await _register(async_client, "ai.hijack.a@secmail.io")
    b = await _register(async_client, "ai.hijack.b@secmail.io")

    conv_a = (await async_client.post(f"{AI}/chat", headers=a, json={"content": "buy 2bhk in mumbai"})).json()["conversation_id"]

    # B replays A's conversation id. It must NOT be written into A's thread.
    res_b = await async_client.post(f"{AI}/chat", headers=b, json={"content": "buy villa in dubai", "conversation_id": conv_a})
    assert res_b.status_code == 200
    assert res_b.json()["conversation_id"] != conv_a

    # A's own follow-up still lands in A's original thread.
    res_a2 = await async_client.post(f"{AI}/chat", headers=a, json={"content": "show me gurgaon", "conversation_id": conv_a})
    assert res_a2.json()["conversation_id"] == conv_a


async def test_propose_unknown_action_type_rejected(async_client: AsyncClient):
    user = await _register(async_client, "ai.unknown@secmail.io")
    res = await async_client.post(f"{AI}/actions", headers=user, json={"action_type": "launch_missiles", "payload": {}})
    assert res.status_code == 400


async def test_send_inquiry_only_executes_after_approval(async_client: AsyncClient):
    seller = await _register(async_client, "ai.seller@secmail.io")
    buyer = await _register(async_client, "ai.buyer@secmail.io")

    listing_id = await _mk_listing(async_client, seller)

    # Propose: a PENDING action with zero side effects.
    propose = await async_client.post(f"{AI}/actions", headers=buyer, json={
        "action_type": "send_inquiry", "payload": {"listing_id": listing_id, "notes": "want a site visit"},
    })
    assert propose.status_code == 201, propose.text
    action = propose.json()
    assert action["status"] == "pending"
    action_id = action["id"]

    # Nothing happened yet: seller's CRM has no lead for this listing.
    before = await async_client.get(f"{CRM}/leads", headers=seller)
    assert all(l["listing_id"] != listing_id for l in before.json())

    # Analytics still show zero inquiries before approval.
    stats_before = await async_client.get(f"{LISTINGS}/{listing_id}/analytics", headers=seller)
    assert stats_before.json()["inquiries"] == 0

    # A stranger cannot decide the buyer's action.
    stranger = await _register(async_client, "ai.stranger@secmail.io")
    assert (await async_client.post(f"{AI}/actions/{action_id}/approve", headers=stranger)).status_code == 404
    assert (await async_client.post(f"{AI}/actions/{action_id}/reject", headers=stranger)).status_code == 404

    # Buyer approves → executor runs, real lead lands in the seller's CRM.
    approved = await async_client.post(f"{AI}/actions/{action_id}/approve", headers=buyer)
    assert approved.status_code == 200, approved.text
    done = approved.json()
    assert done["status"] == "executed"
    assert done["result"]["lead_id"]

    after = await async_client.get(f"{CRM}/leads", headers=seller)
    assert any(l["id"] == done["result"]["lead_id"] for l in after.json())

    # Inquiry counter only moved because of the approval.
    stats_after = await async_client.get(f"{LISTINGS}/{listing_id}/analytics", headers=seller)
    assert stats_after.json()["inquiries"] == 1

    # Approving twice is refused — the action already left PENDING.
    assert (await async_client.post(f"{AI}/actions/{action_id}/approve", headers=buyer)).status_code == 409


async def test_rejected_action_never_executes(async_client: AsyncClient):
    seller = await _register(async_client, "ai.seller2@secmail.io")
    buyer = await _register(async_client, "ai.buyer2@secmail.io")
    listing_id = await _mk_listing(async_client, seller)

    propose = await async_client.post(f"{AI}/actions", headers=buyer, json={
        "action_type": "send_inquiry", "payload": {"listing_id": listing_id},
    })
    action_id = propose.json()["id"]

    rejected = await async_client.post(f"{AI}/actions/{action_id}/reject", headers=buyer)
    assert rejected.status_code == 200
    assert rejected.json()["status"] == "rejected"

    # Rejecting again → already decided.
    assert (await async_client.post(f"{AI}/actions/{action_id}/reject", headers=buyer)).status_code == 409

    # And the seller's CRM stays clean.
    leads = await async_client.get(f"{CRM}/leads", headers=seller)
    assert all(l["listing_id"] != listing_id for l in leads.json())


async def test_approve_claim_is_atomic_single_effect(async_client: AsyncClient):
    """Regression for the TOCTOU double-execution guard.

    The true concurrency race can't be reproduced deterministically over a
    single-file SQLite pool, so we pin the exact invariant the fix relies on: the
    PENDING -> APPROVED conditional UPDATE only ever claims a row that is still
    PENDING (first claimer affects 1 row, a second claimer affects 0), and the
    HTTP approve on an already-claimed action runs no executor at all — so a real
    side effect (a CRM lead) can never happen twice."""
    seller = await _register(async_client, "ai.claim.seller@secmail.io")
    buyer = await _register(async_client, "ai.claim.buyer@secmail.io")
    listing_id = await _mk_listing(async_client, seller)
    action_id = (await async_client.post(f"{AI}/actions", headers=buyer, json={
        "action_type": "send_inquiry", "payload": {"listing_id": listing_id},
    })).json()["id"]

    from app.core import database as db_mod
    from sqlalchemy import update as sa_update
    from app.models.agent_profile import AgentAction, AgentActionStatus

    async def _claim() -> int:
        async with db_mod.AsyncSessionLocal() as s:
            res = await s.execute(
                sa_update(AgentAction)
                .where(AgentAction.id == action_id,
                       AgentAction.status == AgentActionStatus.PENDING)
                .values(status=AgentActionStatus.APPROVED)
            )
            await s.commit()
            return res.rowcount

    # First claim wins the PENDING row; any concurrent second claimer gets 0 rows.
    assert await _claim() == 1
    assert await _claim() == 0

    # The action is no longer PENDING, so approve cannot execute it: 409 and no
    # lead is ever created — at-most-once, never twice.
    resp = await async_client.post(f"{AI}/actions/{action_id}/approve", headers=buyer)
    assert resp.status_code == 409
    leads = await async_client.get(f"{CRM}/leads", headers=seller)
    assert all(l["listing_id"] != listing_id for l in leads.json())

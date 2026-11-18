"""Payments / Smart-Escrow hardening tests.

Before this slice the whole payments router was unauthenticated and kept escrow
in a process-global dict: any anonymous caller could read another deal's buyer
PII, "release" any escrow by sending a role string, and holds were created with
all 7 registry checks pre-set to True. These tests pin the new guarantees:

- endpoints require a bearer token;
- a hold records honest (all-unverified) conditions and payment_verified False;
- escrow state is workspace-scoped — a stranger gets 404, not someone's PII;
- release / refund are platform-admin-only financial transitions.
"""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PAY = "/api/v1/payments"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Escro Buyer", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


# The full checklist a hold must satisfy before it may be released.
from app.models.escrow import unverified_conditions
CONDITION_KEYS = list(unverified_conditions().keys())


async def _mk_hold(client, hdr, deal_id, amount=10000.0):
    res = await client.post(f"{PAY}/escrow/create-token-hold", headers=hdr, json={
        "deal_id": deal_id, "property_id": "prop-1", "token_amount": amount, "currency": "INR",
    })
    assert res.status_code == 201, res.text
    return res.json()


async def test_endpoints_require_authentication(async_client: AsyncClient):
    # Anonymous callers are rejected on every payments surface now.
    assert (await async_client.post(f"{PAY}/subscribe", json={
        "gateway": "razorpay", "agent_name": "x", "agent_email": "x@secmail.io",
    })).status_code == 401
    assert (await async_client.get(f"{PAY}/escrow/deadbeef/status")).status_code == 401
    assert (await async_client.post(f"{PAY}/escrow/create-token-hold", json={
        "deal_id": "d1", "token_amount": 100, "currency": "INR",
    })).status_code == 401
    assert (await async_client.post(f"{PAY}/escrow/d1/release", json={"reason": "x"})).status_code == 401


async def test_hold_records_honest_unverified_state(async_client: AsyncClient):
    buyer = await _register(async_client, "escrow.buyer@secmail.io")
    hold = await _mk_hold(async_client, buyer, "deal-honest", amount=15000.0)

    assert hold["status"] == "locked_in_escrow"
    assert hold["payment_verified"] is False
    # No fabricated guarantee: every registry check starts false.
    assert all(v is False for v in hold["conditions"].values())
    assert hold["amount"] == 15000.0


async def test_escrow_status_is_workspace_scoped(async_client: AsyncClient):
    buyer = await _register(async_client, "escrow.owner@secmail.io")
    other = await _register(async_client, "escrow.other@secmail.io")
    await _mk_hold(async_client, buyer, "deal-private")

    # Owner (the holding workspace) reads their own record.
    mine = await async_client.get(f"{PAY}/escrow/deal-private/status", headers=buyer)
    assert mine.status_code == 200, mine.text
    assert mine.json()["buyer_id"]

    # Another tenant gets 404 — not a leak, and existence is not confirmed.
    foreign = await async_client.get(f"{PAY}/escrow/deal-private/status", headers=other)
    assert foreign.status_code == 404


async def test_release_and_refund_are_admin_only(async_client: AsyncClient):
    buyer = await _register(async_client, "escrow.releaseowner@secmail.io")
    await _mk_hold(async_client, buyer, "deal-release")

    # The buyer — even a workspace owner — cannot release their own escrow.
    denied = await async_client.post(f"{PAY}/escrow/deal-release/release", headers=buyer, json={"reason": "done"})
    assert denied.status_code == 403

    # A bootstrapped platform admin can, but only after the guarantee is earned:
    # deposit verified and every registry condition flipped. Then it is released
    # and the releasing admin is recorded as the actor.
    from app.core.config import settings
    original = settings.BOOTSTRAP_ADMIN_EMAILS
    settings.BOOTSTRAP_ADMIN_EMAILS = ["escrow.admin@secmail.io"]
    try:
        admin = await _register(async_client, "escrow.admin@secmail.io")

        # Premature release: nothing verified yet → 409, and it lists the blockers.
        premature = await async_client.post(f"{PAY}/escrow/deal-release/release", headers=admin, json={"reason": "done"})
        assert premature.status_code == 409, premature.text
        blockers = premature.json()["detail"]
        assert blockers["payment_verified"] is False
        assert set(blockers["unmet_conditions"]) == set(CONDITION_KEYS)

        # Earn the guarantee: verify deposit, then every registry condition.
        assert (await async_client.post(f"{PAY}/escrow/verify-deposit", headers=admin, json={
            "deal_id": "deal-release", "gateway": "bank_escrow", "payment_id": "UTR-release",
        })).status_code == 200
        for key in CONDITION_KEYS:
            vr = await async_client.post(f"{PAY}/escrow/deal-release/verify-condition", headers=admin,
                                         json={"check": key, "verified": True})
            assert vr.status_code == 200, vr.text

        released = await async_client.post(f"{PAY}/escrow/deal-release/release", headers=admin, json={"reason": "Sale executed"})
        assert released.status_code == 200, released.text
        body = released.json()
        assert body["status"] == "released_to_seller"
        assert body["released_by"]
    finally:
        settings.BOOTSTRAP_ADMIN_EMAILS = original

    # Already released → cannot release/refund again.
    again = await async_client.post(f"{PAY}/escrow/deal-release/release", headers=admin, json={"reason": "x"})
    assert again.status_code == 409
    refund = await async_client.post(f"{PAY}/escrow/deal-release/refund?reason=oops", headers=admin)
    assert refund.status_code == 409


async def test_verify_condition_is_admin_only_and_whitelisted(async_client: AsyncClient):
    buyer = await _register(async_client, "escrow.cond.buyer@secmail.io")
    await _mk_hold(async_client, buyer, "deal-cond")

    # A workspace owner cannot flip a registry guarantee — admin/officer only.
    assert (await async_client.post(f"{PAY}/escrow/deal-cond/verify-condition", headers=buyer,
                                    json={"check": CONDITION_KEYS[0], "verified": True})).status_code == 403

    from app.core.config import settings
    original = settings.BOOTSTRAP_ADMIN_EMAILS
    settings.BOOTSTRAP_ADMIN_EMAILS = ["escrow.cond.admin@secmail.io"]
    try:
        admin = await _register(async_client, "escrow.cond.admin@secmail.io")
        # A partial checklist still blocks release.
        ok = await async_client.post(f"{PAY}/escrow/deal-cond/verify-condition", headers=admin,
                                     json={"check": CONDITION_KEYS[0], "verified": True})
        assert ok.status_code == 200, ok.text
        assert ok.json()["conditions"][CONDITION_KEYS[0]] is True

        # Unknown key is rejected — the checklist cannot be injected with.
        bad = await async_client.post(f"{PAY}/escrow/deal-cond/verify-condition", headers=admin,
                                      json={"check": "check_99_injected", "verified": True})
        assert bad.status_code == 400

        # Deposit verified but conditions incomplete → release blocked.
        assert (await async_client.post(f"{PAY}/escrow/verify-deposit", headers=admin, json={
            "deal_id": "deal-cond", "gateway": "bank_escrow", "payment_id": "UTR-cond",
        })).status_code == 200
        blocked = await async_client.post(f"{PAY}/escrow/deal-cond/release", headers=admin, json={"reason": "x"})
        assert blocked.status_code == 409
        assert CONDITION_KEYS[0] not in blocked.json()["detail"]["unmet_conditions"]
    finally:
        settings.BOOTSTRAP_ADMIN_EMAILS = original


async def test_verify_deposit_requires_operator_or_provider_webhook(async_client: AsyncClient, monkeypatch):
    buyer = await _register(async_client, "escrow.verify@secmail.io")
    await _mk_hold(async_client, buyer, "deal-verify")

    # Buyers cannot assert any payment method themselves.
    denied = await async_client.post(f"{PAY}/escrow/verify-deposit", headers=buyer, json={
        "deal_id": "deal-verify", "gateway": "razorpay", "payment_id": "pay_1",
    })
    assert denied.status_code == 403

    from app.core.config import settings
    monkeypatch.setattr(settings, "BOOTSTRAP_ADMIN_EMAILS", ["escrow.verify.admin@secmail.io"])
    admin = await _register(async_client, "escrow.verify.admin@secmail.io")

    # Card-gateway settlement is only accepted through the signed webhook path.
    for gateway in ("razorpay", "stripe"):
        rejected = await async_client.post(f"{PAY}/escrow/verify-deposit", headers=admin, json={
            "deal_id": "deal-verify", "gateway": gateway, "payment_id": "pay_1", "order_id": "order_1",
        })
        assert rejected.status_code == 400

    # A platform operator may record a partner-confirmed bank escrow reference.
    missing_reference = await async_client.post(f"{PAY}/escrow/verify-deposit", headers=admin, json={
        "deal_id": "deal-verify", "gateway": "bank_escrow",
    })
    assert missing_reference.status_code == 400
    ok = await async_client.post(f"{PAY}/escrow/verify-deposit", headers=admin, json={
        "deal_id": "deal-verify", "gateway": "bank_escrow", "payment_id": "UTR-99887",
    })
    assert ok.status_code == 200, ok.text
    assert ok.json()["payment_verified"] is True
    replay = await async_client.post(f"{PAY}/escrow/verify-deposit", headers=admin, json={
        "deal_id": "deal-verify", "gateway": "bank_escrow", "payment_id": "UTR-99887",
    })
    assert replay.status_code == 409

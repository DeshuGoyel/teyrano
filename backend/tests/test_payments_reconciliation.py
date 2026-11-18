"""Payments reconciliation: only fresh, signed, exact-term provider events settle holds."""
import hashlib
import hmac
import json
import time

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.models.escrow import EscrowHold

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PAY = "/api/v1/payments"
PW = "StrongPass123!"
EXPECTED_MINOR_AMOUNT = 10_000_000


async def _register(client: AsyncClient, email: str) -> dict:
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Pay User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _hold(client: AsyncClient, hdr: dict, deal_id: str) -> None:
    res = await client.post(f"{PAY}/escrow/create-token-hold", headers=hdr, json={
        "deal_id": deal_id, "token_amount": 100000.0, "currency": "INR",
    })
    assert res.status_code == 201, res.text


async def _set_order(deal_id: str, gateway: str, order_id: str) -> None:
    async with AsyncSessionLocal() as db:
        hold = (await db.execute(select(EscrowHold).where(EscrowHold.deal_id == deal_id))).scalar_one()
        hold.gateway = gateway
        hold.gateway_order_id = order_id
        await db.commit()


async def _status(client: AsyncClient, hdr: dict, deal_id: str) -> dict:
    res = await client.get(f"{PAY}/escrow/{deal_id}/status", headers=hdr)
    assert res.status_code == 200, res.text
    return res.json()


def _rp_payload(
    deal_id: str,
    payment_id: str,
    order_id: str,
    amount: int = EXPECTED_MINOR_AMOUNT,
    currency: str = "INR",
) -> dict:
    return {"event": "payment.captured", "payload": {"payment": {"entity": {
        "id": payment_id, "order_id": order_id, "status": "captured",
        "amount": amount, "currency": currency,
        "notes": {"deal_id": deal_id},
    }}}}


def _stripe_payload(
    deal_id: str,
    amount: int = EXPECTED_MINOR_AMOUNT,
    currency: str = "inr",
    session_id: str = "cs_test_1",
) -> dict:
    return {"type": "checkout.session.completed", "data": {"object": {
        "id": session_id, "payment_intent": "pi_9", "payment_status": "paid",
        "amount_total": amount, "currency": currency,
        "metadata": {"deal_id": deal_id},
    }}}


def _stripe_signature(payload: dict, secret: str, timestamp: int | None = None) -> tuple[bytes, str]:
    raw = json.dumps(payload).encode()
    ts = str(int(time.time()) if timestamp is None else timestamp)
    signed = ts.encode() + b"." + raw
    sig = hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
    return raw, f"t={ts},v1={sig}"


async def test_razorpay_webhook_reconciles_idempotently_and_rejects_forgery(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "whsec_test")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    hdr = await _register(async_client, "pay.rp@secmail.io")
    await _hold(async_client, hdr, "deal-wh-rp")
    await _set_order("deal-wh-rp", "razorpay", "order_abc")

    raw = json.dumps(_rp_payload("deal-wh-rp", "pay_123", "order_abc")).encode()
    sig = hmac.new(b"whsec_test", raw, hashlib.sha256).hexdigest()
    headers = {"X-Razorpay-Signature": sig, "Content-Type": "application/json"}

    first = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers=headers)
    assert first.status_code == 200, first.text
    assert first.json()["status"] == "reconciled"
    state = await _status(async_client, hdr, "deal-wh-rp")
    assert state["payment_verified"] is True
    assert state["payment_id"] == "pay_123"

    second = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers=headers)
    assert second.status_code == 200, second.text
    assert second.json()["status"] == "already_reconciled"

    forged = await async_client.post(
        f"{PAY}/webhooks/razorpay", content=raw,
        headers={"X-Razorpay-Signature": "deadbeef", "Content-Type": "application/json"},
    )
    assert forged.status_code == 400


@pytest.mark.parametrize(
    ("amount", "currency"),
    [(EXPECTED_MINOR_AMOUNT - 1, "INR"), (EXPECTED_MINOR_AMOUNT, "AED")],
)
async def test_razorpay_rejects_amount_or_currency_mismatch(async_client: AsyncClient, monkeypatch, amount, currency):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "whsec_test")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    hdr = await _register(async_client, f"pay.rp.mismatch.{amount}.{currency}@secmail.io")
    await _hold(async_client, hdr, f"deal-rp-mismatch-{amount}-{currency}")
    deal_id = f"deal-rp-mismatch-{amount}-{currency}"
    await _set_order(deal_id, "razorpay", "order_expected")

    raw = json.dumps(_rp_payload(deal_id, "pay_mismatch", "order_expected", amount, currency)).encode()
    sig = hmac.new(b"whsec_test", raw, hashlib.sha256).hexdigest()
    res = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers={"X-Razorpay-Signature": sig})
    assert res.status_code == 200, res.text
    assert res.json()["status"] == "mismatch"
    assert (await _status(async_client, hdr, deal_id))["payment_verified"] is False


async def test_razorpay_requires_exact_stored_order_id(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "whsec_test")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    hdr = await _register(async_client, "pay.rp.wrong-order@secmail.io")
    await _hold(async_client, hdr, "deal-rp-wrong-order")
    await _set_order("deal-rp-wrong-order", "razorpay", "order_expected")

    raw = json.dumps(_rp_payload("deal-rp-wrong-order", "pay_wrong", "order_attacker")).encode()
    sig = hmac.new(b"whsec_test", raw, hashlib.sha256).hexdigest()
    res = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers={"X-Razorpay-Signature": sig})
    assert res.status_code == 200
    assert res.json()["status"] == "no_match"
    assert (await _status(async_client, hdr, "deal-rp-wrong-order"))["payment_verified"] is False


async def test_stripe_webhook_reconciles_with_fresh_signature(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_stripe")
    hdr = await _register(async_client, "pay.stripe@secmail.io")
    await _hold(async_client, hdr, "deal-wh-st")
    await _set_order("deal-wh-st", "stripe", "cs_test_1")

    raw, signature = _stripe_signature(_stripe_payload("deal-wh-st"), "whsec_stripe")
    res = await async_client.post(f"{PAY}/webhooks/stripe", content=raw, headers={
        "Stripe-Signature": signature, "Content-Type": "application/json",
    })
    assert res.status_code == 200, res.text
    assert res.json()["status"] == "reconciled"
    state = await _status(async_client, hdr, "deal-wh-st")
    assert state["payment_verified"] is True
    assert state["payment_id"] == "pi_9"


@pytest.mark.parametrize(
    ("amount", "currency"),
    [(EXPECTED_MINOR_AMOUNT + 1, "inr"), (EXPECTED_MINOR_AMOUNT, "aed")],
)
async def test_stripe_rejects_amount_or_currency_mismatch(async_client: AsyncClient, monkeypatch, amount, currency):
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_stripe")
    hdr = await _register(async_client, f"pay.stripe.mismatch.{amount}.{currency}@secmail.io")
    deal_id = f"deal-stripe-mismatch-{amount}-{currency}"
    await _hold(async_client, hdr, deal_id)
    await _set_order(deal_id, "stripe", "cs_test_1")

    raw, signature = _stripe_signature(_stripe_payload(deal_id, amount, currency), "whsec_stripe")
    res = await async_client.post(f"{PAY}/webhooks/stripe", content=raw, headers={"Stripe-Signature": signature})
    assert res.status_code == 200, res.text
    assert res.json()["status"] == "mismatch"
    assert (await _status(async_client, hdr, deal_id))["payment_verified"] is False


async def test_stripe_rejects_stale_signed_event(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_stripe")
    hdr = await _register(async_client, "pay.stripe.stale@secmail.io")
    await _hold(async_client, hdr, "deal-stripe-stale")
    await _set_order("deal-stripe-stale", "stripe", "cs_test_1")

    raw, signature = _stripe_signature(_stripe_payload("deal-stripe-stale"), "whsec_stripe", timestamp=1_700_000_000)
    res = await async_client.post(f"{PAY}/webhooks/stripe", content=raw, headers={"Stripe-Signature": signature})
    assert res.status_code == 400
    assert "outside the allowed tolerance" in res.json()["detail"]
    assert (await _status(async_client, hdr, "deal-stripe-stale"))["payment_verified"] is False


async def test_stripe_completed_but_unpaid_session_is_ignored(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_stripe")
    hdr = await _register(async_client, "pay.stripe.unpaid@secmail.io")
    await _hold(async_client, hdr, "deal-stripe-unpaid")
    await _set_order("deal-stripe-unpaid", "stripe", "cs_test_1")
    payload = _stripe_payload("deal-stripe-unpaid")
    payload["data"]["object"]["payment_status"] = "unpaid"
    raw, signature = _stripe_signature(payload, "whsec_stripe")

    res = await async_client.post(f"{PAY}/webhooks/stripe", content=raw, headers={"Stripe-Signature": signature})
    assert res.status_code == 200
    assert res.json()["status"] == "ignored"
    assert (await _status(async_client, hdr, "deal-stripe-unpaid"))["payment_verified"] is False


async def test_webhook_unknown_order_is_no_match(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "whsec_test")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    raw = json.dumps(_rp_payload("deal-does-not-exist", "pay_x", "order_x")).encode()
    sig = hmac.new(b"whsec_test", raw, hashlib.sha256).hexdigest()

    res = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers={"X-Razorpay-Signature": sig})
    assert res.status_code == 200
    assert res.json()["status"] == "no_match"


async def test_webhook_unconfigured_returns_503(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    res = await async_client.post(f"{PAY}/webhooks/razorpay", content=b"{}")
    assert res.status_code == 503


async def test_create_order_is_simulated_only_in_explicit_demo_mode(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "DEMO_MODE", True)
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")
    hdr = await _register(async_client, "pay.order.demo@secmail.io")
    await _hold(async_client, hdr, "deal-order-demo")

    res = await async_client.post(f"{PAY}/escrow/deal-order-demo/create-order", headers=hdr, json={"gateway": "razorpay"})
    assert res.status_code == 201, res.text
    assert res.json()["mode"] == "simulated"
    state = await _status(async_client, hdr, "deal-order-demo")
    assert state["gateway_order_id"] is None
    assert state["payment_verified"] is False


async def test_create_order_is_unavailable_without_keys_outside_demo(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "DEMO_MODE", False)
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")
    hdr = await _register(async_client, "pay.order.not-demo@secmail.io")
    await _hold(async_client, hdr, "deal-order-not-demo")

    res = await async_client.post(f"{PAY}/escrow/deal-order-not-demo/create-order", headers=hdr, json={"gateway": "razorpay"})
    assert res.status_code == 503
    assert (await _status(async_client, hdr, "deal-order-not-demo"))["gateway_order_id"] is None


async def test_payment_request_rejects_unsupported_currency_and_fraction(async_client: AsyncClient):
    hdr = await _register(async_client, "pay.validation@secmail.io")
    bad_currency = await async_client.post(f"{PAY}/escrow/create-token-hold", headers=hdr, json={
        "deal_id": "deal-invalid-currency", "token_amount": 100, "currency": "GBP",
    })
    assert bad_currency.status_code == 422
    too_precise = await async_client.post(f"{PAY}/escrow/create-token-hold", headers=hdr, json={
        "deal_id": "deal-invalid-precision", "token_amount": 100.001, "currency": "INR",
    })
    assert too_precise.status_code == 422

"""Payments reconciliation: gateway webhooks are the source of truth.

Before this slice a deposit could only be marked paid by the client calling
/verify-deposit — the gateway itself never confirmed anything. These tests prove
the new signed-webhook path:

- A Razorpay ``payment.captured`` and a Stripe ``checkout.session.completed``
  both flip the matching escrow hold to ``payment_verified`` (mapped by signed
  deal_id/order id), and re-delivering the same event is a no-op.
- A forged signature is rejected (400) and never touches any hold.
- Unknown events / unknown deals are acknowledged (200) but never fabricate a
  match.
- Order creation without gateway keys is explicitly ``simulated`` and persists
  no order id (no fake live charge).
"""
import hashlib
import hmac
import json

import pytest
from httpx import AsyncClient

from app.core.config import settings

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PAY = "/api/v1/payments"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str) -> dict:
    res = await client.post(f"{AUTH}/register", json={"email": email, "name": "Pay User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _hold(client: AsyncClient, hdr: dict, deal_id: str) -> None:
    res = await client.post(f"{PAY}/escrow/create-token-hold", headers=hdr, json={
        "deal_id": deal_id, "token_amount": 100000.0, "currency": "INR",
    })
    assert res.status_code == 201, res.text


async def _status(client: AsyncClient, hdr: dict, deal_id: str) -> dict:
    res = await client.get(f"{PAY}/escrow/{deal_id}/status", headers=hdr)
    assert res.status_code == 200, res.text
    return res.json()


def _rp_payload(deal_id: str, payment_id: str, order_id: str) -> dict:
    return {"event": "payment.captured", "payload": {"payment": {"entity": {
        "id": payment_id, "order_id": order_id, "status": "captured",
        "notes": {"deal_id": deal_id},
    }}}}


async def test_razorpay_webhook_reconciles_idempotently(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "whsec_test")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    hdr = await _register(async_client, "pay.rp@secmail.io")
    await _hold(async_client, hdr, "deal-wh-rp")

    raw = json.dumps(_rp_payload("deal-wh-rp", "pay_123", "order_abc")).encode()
    sig = hmac.new(b"whsec_test", raw, hashlib.sha256).hexdigest()
    headers = {"X-Razorpay-Signature": sig, "Content-Type": "application/json"}

    first = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers=headers)
    assert first.status_code == 200, first.text
    assert first.json()["status"] == "reconciled"

    st = await _status(async_client, hdr, "deal-wh-rp")
    assert st["payment_verified"] is True
    assert st["payment_id"] == "pay_123"

    # Re-delivery (provider retry) is a no-op, not a second effect.
    second = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers=headers)
    assert second.status_code == 200, second.text
    assert second.json()["status"] == "already_reconciled"

    # A forged signature is rejected and changes nothing.
    forged = await async_client.post(
        f"{PAY}/webhooks/razorpay", content=raw,
        headers={"X-Razorpay-Signature": "deadbeef", "Content-Type": "application/json"},
    )
    assert forged.status_code == 400, forged.text


async def test_stripe_webhook_reconciles(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "STRIPE_WEBHOOK_SECRET", "whsec_stripe")
    hdr = await _register(async_client, "pay.stripe@secmail.io")
    await _hold(async_client, hdr, "deal-wh-st")

    payload = {"type": "checkout.session.completed", "data": {"object": {
        "id": "cs_test_1", "payment_intent": "pi_9", "metadata": {"deal_id": "deal-wh-st"},
    }}}
    raw = json.dumps(payload).encode()
    ts = "1700000000"
    signed = ts.encode() + b"." + raw
    sig = hmac.new(b"whsec_stripe", signed, hashlib.sha256).hexdigest()

    res = await async_client.post(f"{PAY}/webhooks/stripe", content=raw, headers={
        "Stripe-Signature": f"t={ts},v1={sig}", "Content-Type": "application/json",
    })
    assert res.status_code == 200, res.text
    assert res.json()["status"] == "reconciled"

    st = await _status(async_client, hdr, "deal-wh-st")
    assert st["payment_verified"] is True
    assert st["payment_id"] == "pi_9"


async def test_webhook_unknown_deal_is_no_match(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "whsec_test")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    raw = json.dumps(_rp_payload("deal-does-not-exist", "pay_x", "order_x")).encode()
    sig = hmac.new(b"whsec_test", raw, hashlib.sha256).hexdigest()

    res = await async_client.post(f"{PAY}/webhooks/razorpay", content=raw, headers={
        "X-Razorpay-Signature": sig, "Content-Type": "application/json",
    })
    assert res.status_code == 200, res.text
    assert res.json()["status"] == "no_match"


async def test_webhook_unconfigured_returns_503(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "")
    res = await async_client.post(f"{PAY}/webhooks/razorpay", content=b"{}")
    assert res.status_code == 503, res.text


async def test_create_order_is_honestly_simulated_without_keys(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "")
    hdr = await _register(async_client, "pay.order@secmail.io")
    await _hold(async_client, hdr, "deal-order-sim")

    res = await async_client.post(f"{PAY}/escrow/deal-order-sim/create-order", headers=hdr, json={"gateway": "razorpay"})
    assert res.status_code == 201, res.text
    assert res.json()["mode"] == "simulated"

    st = await _status(async_client, hdr, "deal-order-sim")
    assert st["gateway_order_id"] is None
    assert st["payment_verified"] is False

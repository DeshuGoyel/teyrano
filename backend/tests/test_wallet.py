"""Wallet / promotion-credit slice.

Proven here (money-adjacent surface, so the bar is high):
1. A top-up grants credits and is recorded as a CREDIT ledger line; the running
   balance reflects it.
2. Promoting a listing debits exactly ``days`` credits (transparent 1/day price),
   atomically with the promotion, and the charge is on the ledger.
3. A promotion the wallet cannot pay for is rejected with 402 and leaves the
   promotion (and balance) untouched — no partial state.
4. Credit balances are isolated per tenant: one workspace's top-up never shows
   on another's wallet.
5. The public FX endpoint answers without auth and honestly labels its source.
"""
import pytest
from httpx import AsyncClient

from app.core.config import settings

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
PROPERTIES = "/api/v1/properties"
LISTINGS = "/api/v1/listings"
WALLET = "/api/v1/wallet"
PW = "StrongPass123!"


@pytest.fixture(autouse=True)
def enable_demo_wallet_topups(monkeypatch):
    monkeypatch.setattr(settings, "DEMO_MODE", True, raising=False)


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Wallet Owner", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _topup(client: AsyncClient, hdr, credits: int):
    r = await client.post(f"{WALLET}/topup", headers=hdr, json={"credits": credits})
    assert r.status_code == 200, r.text
    return r.json()


async def _balance(client: AsyncClient, hdr):
    r = await client.get(f"{WALLET}/", headers=hdr)
    assert r.status_code == 200, r.text
    return r.json()


async def _mk_listing(client, seller_hdr):
    prop = await client.post(f"{PROPERTIES}/", headers=seller_hdr, json={
        "title": "Wallet 1BHK", "address_line1": "2 Ledger Rd", "city": "Pune",
        "state_province": "MH", "postal_code": "411002", "country_code": "IN",
        "property_type": "apartment", "bedrooms": 1,
    })
    assert prop.status_code == 201, prop.text
    res = await client.post(f"{LISTINGS}/", headers=seller_hdr, json={
        "property_id": prop.json()["id"], "listing_type": "sale", "asking_price": 400000,
    })
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def test_topup_grants_credit_and_records_ledger(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    hdr = await _register(async_client, "wallet.topup@secmail.io")
    granted = await _topup(async_client, hdr, 100)
    assert granted["granted"] == 100
    assert granted["balance_after"] == 100
    # Honesty: the simulated grant is labelled, never presented as captured cash.
    assert granted["mode"] == "simulated"

    body = await _balance(async_client, hdr)
    assert body["balance"] == 100
    assert body["credits_unit"] == "promotion_credits"
    credit_txns = [t for t in body["transactions"] if t["kind"] == "credit"]
    assert credit_txns and credit_txns[0]["amount"] == 100


async def test_topup_refused_outside_demo_mode_without_ledger_credit(async_client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "DEMO_MODE", False, raising=False)
    # Environment is not a substitute for the explicit demo-mode setting.
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    hdr = await _register(async_client, "wallet.topup.disabled@secmail.io")

    res = await async_client.post(f"{WALLET}/topup", headers=hdr, json={"credits": 100})
    assert res.status_code == 403
    assert "demo mode" in res.json()["detail"].lower()

    body = await _balance(async_client, hdr)
    assert body["balance"] == 0
    assert not [t for t in body["transactions"] if t["kind"] == "credit"]


async def test_promote_debits_days_and_writes_ledger(async_client: AsyncClient):
    hdr = await _register(async_client, "wallet.spend@secmail.io")
    listing_id = await _mk_listing(async_client, hdr)
    await _topup(async_client, hdr, 10)

    promote = await async_client.post(
        f"{LISTINGS}/{listing_id}/promote", headers=hdr,
        json={"bid_amount": 250, "days": 7},
    )
    assert promote.status_code == 200, promote.text
    assert promote.json()["is_promoted"] is True

    body = await _balance(async_client, hdr)
    assert body["balance"] == 3  # 10 - 7 (1 credit/day)
    debit = [t for t in body["transactions"] if t["kind"] == "debit"][0]
    assert debit["amount"] == 7
    assert debit["balance_after"] == 3
    assert debit["reference_type"] == "listing"
    assert debit["reference_id"] == listing_id


async def test_promote_without_credits_is_402_and_no_state_change(async_client: AsyncClient):
    hdr = await _register(async_client, "wallet.broke@secmail.io")
    listing_id = await _mk_listing(async_client, hdr)

    before = await _balance(async_client, hdr)
    assert before["balance"] == 0

    res = await async_client.post(
        f"{LISTINGS}/{listing_id}/promote", headers=hdr,
        json={"bid_amount": 250, "days": 3},
    )
    assert res.status_code == 402, res.text

    # Rejected charge must not have promoted the listing nor altered the ledger.
    assert (await async_client.get(f"{LISTINGS}/{listing_id}/promote", headers=hdr)).json()["is_promoted"] is False
    after = await _balance(async_client, hdr)
    assert after["balance"] == 0
    assert not [t for t in after["transactions"] if t["kind"] == "debit"]


async def test_wallet_is_isolated_per_tenant(async_client: AsyncClient):
    a = await _register(async_client, "wallet.tenantA@secmail.io")
    b = await _register(async_client, "wallet.tenantB@secmail.io")

    await _topup(async_client, a, 50)

    ws_a = (await _balance(async_client, a))["workspace_id"]
    body_b = await _balance(async_client, b)
    # Each caller resolves against their own active workspace; balances never leak.
    assert body_b["balance"] == 0
    assert body_b["workspace_id"] != ws_a


async def test_fx_latest_is_public_and_labelled(async_client: AsyncClient):
    # No Authorization header — intentionally anonymous reference data.
    res = await async_client.get("/api/v1/fx/latest")
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["base"] == "USD"
    assert body["source"] in {"live", "live_stale", "static"}
    # USD is the comparison basis, so it is always exactly 1.0 regardless of feed.
    assert body["usd_per_unit"]["USD"] == 1.0

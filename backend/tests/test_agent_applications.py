"""The founding-seat funnel: a public application that must be honest about what it did.

The marketing site invites brokers to claim one of the first fifty founding seats.
Before this surface existed the form could only either do nothing or fake a
confirmation the platform could not look up. These tests pin the four promises that
make "we received your application" a checkable claim rather than a polite lie:

1. A real submission writes exactly one row that a platform admin can then read back
   through the API - so a 201 is never a response that persisted nothing.
2. The honeypot (``website``) is silently swallowed: the caller still sees the success
   envelope, but **no row is stored**. If it stored, the admin queue would fill with
   bots and "we call everyone within 2 working days" would become unkeepable.
3. One application per address per 24h - a double submit is refused, not duplicated.
4. The read surface is platform-admin only: anonymity is refused with 401, an ordinary
   account with 403, and only the bootstrap admin sees the pile.

Falsify-first (design-audit rule 9): the honeypot and duplicate guards each have a
test that fails the moment the guard is commented out - see the mutation notes in the
slice doc. A test here that only asserted the 201 status would pass even if nothing was
stored, so every happy-path assertion is followed by a read-back.
"""
from typing import Dict

import pytest
from httpx import AsyncClient

from app.core.config import settings

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
AGENTS = "/api/v1/agents"
APPLY = f"{AGENTS}/founding-apply"
LIST = f"{AGENTS}/applications"
PW = "StrongPass123!"
NEXT_STEP = "We call within 2 working days"


def _payload(email: str, **overrides) -> Dict:
    body = {
        "full_name": "Aisha Rahman",
        "agency": "Gulf Coast Realty",
        "email": email,
        "phone": "+971501234567",
        "city": "Dubai",
        "country_code": "ae",
        "plan": "seat",
        "notes": "Focusing on Business Bay resale.",
    }
    body.update(overrides)
    return body


async def _register(client: AsyncClient, email: str) -> Dict[str, str]:
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Desk", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _as_admin(client: AsyncClient, email: str) -> Dict[str, str]:
    """Register a bootstrap platform admin, then restore the allowlist. The flag is
    read from BOOTSTRAP_ADMIN_EMAILS at sign-up, so the patch must wrap registration."""
    original = settings.BOOTSTRAP_ADMIN_EMAILS
    settings.BOOTSTRAP_ADMIN_EMAILS = [email]
    try:
        return await _register(client, email)
    finally:
        settings.BOOTSTRAP_ADMIN_EMAILS = original


# ---------------------------------------------------------------------------
# 1. A real submission is stored, not just acknowledged
# ---------------------------------------------------------------------------
async def test_application_is_received_and_actually_stored(async_client: AsyncClient):
    admin = await _as_admin(async_client, "s2.desk.admin@secmail.io")

    res = await async_client.post(APPLY, json=_payload("s2.applicant@secmail.io"))
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["status"] == "received"
    assert body["next_step"] == NEXT_STEP
    assert body["id"]

    # Read it back: the 201 must correspond to a row the admin can see, otherwise
    # "received" would be a claim with nothing behind it.
    pile = await async_client.get(LIST, headers=admin)
    assert pile.status_code == 200, pile.text
    row = next((r for r in pile.json() if r["email"] == "s2.applicant@secmail.io"), None)
    assert row is not None, "201 returned but no row was persisted"
    assert row["id"] == body["id"]
    assert row["status"] == "new"
    assert row["plan"] == "seat"
    # The schema validator upper-cases the ISO country code before it is stored.
    assert row["country_code"] == "AE"


# ---------------------------------------------------------------------------
# 2. Field validation rejects bad input at the edge
# ---------------------------------------------------------------------------
async def test_invalid_fields_are_rejected(async_client: AsyncClient):
    cases = [
        ("email", "not-an-email"),      # EmailStr
        ("plan", "gold-plated"),        # not seat|agency
        ("country_code", "ARE"),        # not exactly 2 chars
        ("phone", "123"),               # below min_length
    ]
    for i, (field, value) in enumerate(cases):
        payload = _payload(f"s2.bad{i}@secmail.io")
        payload[field] = value
        res = await async_client.post(APPLY, json=payload)
        assert res.status_code == 422, (field, value, res.text)


async def test_missing_required_field_is_rejected(async_client: AsyncClient):
    payload = _payload("s2.missing@secmail.io")
    del payload["city"]
    res = await async_client.post(APPLY, json=payload)
    assert res.status_code == 422, res.text


# ---------------------------------------------------------------------------
# 3. The honeypot is silently accepted and never stored
# ---------------------------------------------------------------------------
async def test_honeypot_submission_stores_nothing(async_client: AsyncClient):
    admin = await _as_admin(async_client, "s2.honeypot.admin@secmail.io")

    res = await async_client.post(APPLY, json=_payload("s2.bot@secmail.io", website="http://spam.example"))
    # The reply is indistinguishable from a real success so the bot learns nothing...
    assert res.status_code == 201, res.text
    assert res.json()["status"] == "received"

    # ...but nothing reached the database. This is the falsify-critical assertion:
    # delete the honeypot guard in the route and this read-back finds the row.
    pile = await async_client.get(LIST, headers=admin)
    assert pile.status_code == 200, pile.text
    assert all(r["email"] != "s2.bot@secmail.io" for r in pile.json()), \
        "honeypot submission was stored despite the trap"


# ---------------------------------------------------------------------------
# 4. One application per address per 24h
# ---------------------------------------------------------------------------
async def test_duplicate_within_24h_is_conflicted(async_client: AsyncClient):
    first = await async_client.post(APPLY, json=_payload("s2.dup@secmail.io"))
    assert first.status_code == 201, first.text

    second = await async_client.post(APPLY, json=_payload("s2.dup@secmail.io"))
    assert second.status_code == 409, second.text


# ---------------------------------------------------------------------------
# 5. The read surface is platform-admin only
# ---------------------------------------------------------------------------
async def test_applications_are_platform_admin_only(async_client: AsyncClient):
    assert (await async_client.get(LIST)).status_code == 401

    stranger = await _register(async_client, "s2.stranger@secmail.io")
    denied = await async_client.get(LIST, headers=stranger)
    assert denied.status_code == 403, denied.text

    admin = await _as_admin(async_client, "s2.admin.only@secmail.io")
    ok = await async_client.get(LIST, headers=admin)
    assert ok.status_code == 200, ok.text

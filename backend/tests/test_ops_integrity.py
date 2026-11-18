"""Operational integrity: honest health + billing-entitlement guard.

- ``/health`` must reflect reality: a real DB ping, Redis honestly reported as
  not configured (this build has no Redis client wired), never a hardcoded
  "connected".
- A workspace owner cannot self-escalate their plan by editing the record; plan
  is a paid entitlement, so the write is refused while a rename still works.
"""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
HEALTH = "/api/v1/health"
WORKSPACES = "/api/v1/workspaces"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Ops User", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def test_health_is_honest(async_client: AsyncClient):
    res = await async_client.get(HEALTH)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"
    # Redis is not wired in this build; claiming "connected" would be a lie.
    assert body["redis"] == "not_configured"
    assert body["storage"] == "local"


async def test_health_does_not_claim_unimplemented_s3_is_available(async_client: AsyncClient, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "STORAGE_BACKEND", "s3")
    res = await async_client.get(HEALTH)
    assert res.status_code == 503, res.text
    assert res.json()["status"] == "degraded"
    assert res.json()["storage"] == "unsupported:s3"


async def test_owner_cannot_self_escalate_plan(async_client: AsyncClient):
    hdr = await _register(async_client, "ops.plan@secmail.io")
    wss = await async_client.get(WORKSPACES, headers=hdr)
    assert wss.status_code == 200, wss.text
    ws = wss.json()[0]
    ws_id = ws["id"]

    # Attempted upgrade to a higher plan without billing -> refused.
    escalate = await async_client.patch(f"{WORKSPACES}/{ws_id}", headers=hdr, json={"plan": "enterprise"})
    assert escalate.status_code == 403, escalate.text

    # The plan is unchanged after the refused attempt.
    after = await async_client.get(f"{WORKSPACES}/{ws_id}", headers=hdr)
    assert after.json()["plan"] == ws["plan"]

    # Renaming the workspace is still a normal owner action.
    rename = await async_client.patch(f"{WORKSPACES}/{ws_id}", headers=hdr, json={"name": "Renamed Brain"})
    assert rename.status_code == 200, rename.text
    assert rename.json()["name"] == "Renamed Brain"

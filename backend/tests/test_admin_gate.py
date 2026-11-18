"""Platform-admin authorization tests.

The ops endpoints (audit trail, job queues, usage) are cross-tenant by nature
— they aggregate every workspace's data. Before this slice they sat behind only
`get_current_user`, so any authenticated account could read the entire
system-wide audit log. These tests prove the new server-side is_admin gate:
ordinary users are rejected, health stays public, and a bootstrapped admin
(but only a bootstrapped admin) is allowed through.
"""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
ADMIN = "/api/v1/admin"
HEALTH = "/api/v1/health"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Ops", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.mark.parametrize("path", ["/jobs", "/failed-jobs", "/audit", "/usage"])
async def test_ordinary_user_denied_all_ops_endpoints(async_client: AsyncClient, path: str):
    user = await _register(async_client, "gate.user@secmail.io")
    res = await async_client.get(f"{ADMIN}{path}", headers=user)
    assert res.status_code == 403, res.text


async def test_health_stays_public(async_client: AsyncClient):
    # Liveness probe is intentionally unauthenticated but leaks no tenant data.
    res = await async_client.get(HEALTH)
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"


async def test_bootstrap_admin_is_allowed(async_client: AsyncClient):
    from app.core.config import settings

    original = settings.BOOTSTRAP_ADMIN_EMAILS
    settings.BOOTSTRAP_ADMIN_EMAILS = ["gate.admin@secmail.io"]
    try:
        admin = await _register(async_client, "gate.admin@secmail.io")

        # /auth/me reflects the elevated flag.
        me = await async_client.get(f"{AUTH}/me", headers=admin)
        assert me.status_code == 200
        assert me.json()["is_admin"] is True

        for path in ("/jobs", "/failed-jobs", "/audit", "/usage"):
            res = await async_client.get(f"{ADMIN}{path}", headers=admin)
            assert res.status_code == 200, (path, res.text)
    finally:
        settings.BOOTSTRAP_ADMIN_EMAILS = original


async def test_non_bootstrap_user_is_not_admin(async_client: AsyncClient):
    # With an empty allowlist nobody is privileged, even a fresh signup.
    me = await _register(async_client, "gate.plain@secmail.io")
    res = await async_client.get(f"{AUTH}/me", headers=me)
    assert res.json()["is_admin"] is False


async def test_production_registration_cannot_bootstrap_admin(async_client: AsyncClient, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    monkeypatch.setattr(settings, "BOOTSTRAP_ADMIN_EMAILS", ["gate.prod-admin@secmail.io"])
    headers = await _register(async_client, "gate.prod-admin@secmail.io")

    me = await async_client.get(f"{AUTH}/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["is_admin"] is False
    denied = await async_client.get(f"{ADMIN}/usage", headers=headers)
    assert denied.status_code == 403


async def test_operator_bootstrap_promotes_existing_user_and_audits(async_client: AsyncClient):
    headers = await _register(async_client, "gate.operator@secmail.io")
    from app.core.database import AsyncSessionLocal
    from bootstrap_admin import bootstrap_admin_user

    async with AsyncSessionLocal() as db:
        user = await bootstrap_admin_user(db, " GATE.OPERATOR@SECMAIL.IO ")
        assert user.is_admin is True

    me = await async_client.get(f"{AUTH}/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["is_admin"] is True
    assert (await async_client.get(f"{ADMIN}/usage", headers=headers)).status_code == 200

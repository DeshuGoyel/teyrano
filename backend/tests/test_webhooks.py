
# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (automations). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('automations')
import logging
from datetime import date

import pytest
from httpx import AsyncClient
from app.core.config import settings
import app.api.v1.webhooks as webhooks_module


@pytest.mark.asyncio
async def test_n8n_webhook_authentication(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]

    # 1. Reject without secret
    payload = {
        "event": "task.create",
        "data": {"title": "Automated Trigger via n8n", "description": "Triggered from pipeline"},
    }
    res_unauth = await async_client.post(
        f"/api/v1/webhooks/n8n/{ws_id}",
        json=payload,
    )
    assert res_unauth.status_code == 401

    # 2. Accept with valid secret header
    res_auth = await async_client.post(
        f"/api/v1/webhooks/n8n/{ws_id}",
        json=payload,
        headers={"X-Teyrano-Secret": settings.N8N_WEBHOOK_SECRET},
    )
    assert res_auth.status_code == 200
    data = res_auth.json()
    assert data["status"] == "success"
    assert "task_id" in data


@pytest.mark.asyncio
async def test_deprecated_legacy_header_still_authenticates_before_sunset(
    async_client: AsyncClient, seed_test_users: dict, caplog
):
    """R1 shim: X-Nexus-Secret keeps working for one release, is logged as
    deprecated per request, and only until DEPRECATED_HEADER_SUNSET."""
    ws_id = seed_test_users["workspace_id"]
    payload = {
        "event": "task.create",
        "data": {"title": "Legacy flow", "description": "Pre-rename n8n config"},
    }
    with caplog.at_level(logging.WARNING, logger="app.api.v1.webhooks"):
        res = await async_client.post(
            f"/api/v1/webhooks/n8n/{ws_id}",
            json=payload,
            headers={"X-Nexus-Secret": settings.N8N_WEBHOOK_SECRET},
        )
    assert res.status_code == 200, res.text
    assert any("Deprecated webhook header" in r.message for r in caplog.records), \
        "legacy-header use must be logged as deprecated"


@pytest.mark.asyncio
async def test_legacy_header_rejected_after_sunset(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    """The announced sunset is enforced by the code, not just by the docstring."""
    monkeypatch.setattr(webhooks_module, "DEPRECATED_HEADER_SUNSET", date(2020, 1, 1))
    ws_id = seed_test_users["workspace_id"]
    res = await async_client.post(
        f"/api/v1/webhooks/n8n/{ws_id}",
        json={"event": "task.create", "data": {"title": "Too late", "description": "x"}},
        headers={"X-Nexus-Secret": settings.N8N_WEBHOOK_SECRET},
    )
    assert res.status_code == 401
    assert "X-Teyrano-Secret" in res.json()["detail"]


@pytest.mark.asyncio
async def test_primary_header_takes_precedence_over_legacy(
    async_client: AsyncClient, seed_test_users: dict
):
    """A bad X-Teyrano-Secret must not be papered over by a valid legacy alias -
    otherwise the deprecated header stays a working backdoor around rotation."""
    ws_id = seed_test_users["workspace_id"]
    res = await async_client.post(
        f"/api/v1/webhooks/n8n/{ws_id}",
        json={"event": "task.create", "data": {"title": "Mixed", "description": "x"}},
        headers={
            "X-Teyrano-Secret": "wrong-secret",
            "X-Nexus-Secret": settings.N8N_WEBHOOK_SECRET,
        },
    )
    assert res.status_code == 401


async def _create_automation(client: AsyncClient, editor_token: str, ws_id: str) -> str:
    res = await client.post(
        f"/api/v1/workspaces/{ws_id}/automations",
        headers={"Authorization": f"Bearer {editor_token}"},
        json={"provider": "n8n"},
    )
    assert res.status_code == 201, res.text
    return res.json()["id"]


@pytest.mark.asyncio
async def test_automation_runs_are_honest_and_tenant_scoped(
    async_client: AsyncClient, seed_test_users: dict
):
    """Regression for the two defects on GET /automations/{id}/runs:
    (a) it fabricated hardcoded 'success' runs, and (b) it leaked any tenant's
    integration to any authenticated caller (BOLA)."""
    ws_id = seed_test_users["workspace_id"]
    editor = seed_test_users["editor"]["token"]
    owner = seed_test_users["owner"]["token"]
    auto_id = await _create_automation(async_client, editor, ws_id)

    # A member gets the honest answer: no persisted run ledger => empty list,
    # never an invented success record.
    mine = await async_client.get(
        f"/api/v1/automations/{auto_id}/runs",
        headers={"Authorization": f"Bearer {owner}"},
    )
    assert mine.status_code == 200, mine.text
    assert mine.json() == []

    # An outsider (different workspace) is refused before anything leaks.
    reg = await async_client.post(
        "/api/v1/auth/register",
        json={"accepted_terms": True, "accepted_privacy_notice": True, "email": "runs.outsider@secmail.io", "name": "Outsider", "password": "StrongPass123!"},
    )
    assert reg.status_code == 201, reg.text
    outsider = {"Authorization": f"Bearer {reg.json()['access_token']}"}
    denied = await async_client.get(f"/api/v1/automations/{auto_id}/runs", headers=outsider)
    assert denied.status_code == 403

    # A non-existent integration id is 404.
    missing = await async_client.get(
        "/api/v1/automations/does-not-exist-0000000/runs",
        headers={"Authorization": f"Bearer {owner}"},
    )
    assert missing.status_code == 404

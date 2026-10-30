import pytest
from httpx import AsyncClient
from app.core.config import settings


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
        headers={"X-Nexus-Secret": settings.N8N_WEBHOOK_SECRET},
    )
    assert res_auth.status_code == 200
    data = res_auth.json()
    assert data["status"] == "success"
    assert "task_id" in data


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
        json={"email": "runs.outsider@secmail.io", "name": "Outsider", "password": "StrongPass123!"},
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

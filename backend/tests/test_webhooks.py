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

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_rbac_workspace_update(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    owner_token = seed_test_users["owner"]["token"]
    viewer_token = seed_test_users["viewer"]["token"]

    # 1. Viewer trying to update workspace settings -> 403 Forbidden
    res_viewer = await async_client.patch(
        f"/api/v1/workspaces/{ws_id}",
        json={"name": "Hacked Workspace"},
        headers={"Authorization": f"Bearer {viewer_token}"},
    )
    assert res_viewer.status_code == 403

    # 2. Owner renaming the workspace -> 200 OK
    res_owner = await async_client.patch(
        f"/api/v1/workspaces/{ws_id}",
        json={"name": "Updated By Owner"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert res_owner.status_code == 200
    assert res_owner.json()["name"] == "Updated By Owner"

    # 3. But plan is a paid entitlement: an owner cannot self-escalate it.
    res_escalate = await async_client.patch(
        f"/api/v1/workspaces/{ws_id}",
        json={"plan": "enterprise"},
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert res_escalate.status_code == 403


@pytest.mark.asyncio
async def test_rbac_member_management(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    owner_token = seed_test_users["owner"]["token"]
    editor_token = seed_test_users["editor"]["token"]

    # Editor trying to invite member -> 403 Forbidden (Owner only)
    res_editor = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/members",
        json={"email": "newbie@teyrano.example", "role": "viewer"},
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert res_editor.status_code == 403

    # Owner can list members -> 200 OK
    res_members = await async_client.get(
        f"/api/v1/workspaces/{ws_id}/members",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert res_members.status_code == 200
    assert len(res_members.json()) == 3

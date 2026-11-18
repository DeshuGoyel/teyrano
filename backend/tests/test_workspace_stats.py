"""Workspace telemetry must be real and tenant-scoped.

The admin settings screen used to read ``/admin/usage`` (cross-tenant, platform
admin only) and silently substitute invented numbers when that 403'd. These
tests pin the replacement: a workspace reads its own counters, a stranger reads
nothing, and another tenant's rows are never counted.
"""

import pytest
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from app.models.models import (
    Chunk,
    ChatSession,
    Document,
    DocumentStatus,
    Memory,
    Message,
    Report,
    Task,
    TaskStatus,
)

pytestmark = pytest.mark.asyncio

WS = "/api/v1/workspaces"


async def _register_outsider(client: AsyncClient) -> dict:
    res = await client.post(
        "/api/v1/auth/register",
        json={"accepted_terms": True, "accepted_privacy_notice": True, "email": "outsider@example.com", "name": "Outsider", "password": "Password123!"},
    )
    assert res.status_code in (200, 201), res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def test_non_member_cannot_read_workspace_telemetry(
    async_client: AsyncClient, seed_test_users: dict
):
    ws_id = seed_test_users["workspace_id"]
    outsider = await _register_outsider(async_client)

    res = await async_client.get(f"{WS}/{ws_id}/stats", headers=outsider)
    assert res.status_code == 403


async def test_member_sees_its_own_real_counters(
    async_client: AsyncClient, seed_test_users: dict
):
    ws_id = seed_test_users["workspace_id"]
    editor = {"Authorization": f"Bearer {seed_test_users['editor']['token']}"}
    viewer = {"Authorization": f"Bearer {seed_test_users['viewer']['token']}"}

    # A brand-new workspace genuinely has nothing but its three members. A zero
    # here must be reported as zero, never padded to a plausible-looking number.
    empty = await async_client.get(f"{WS}/{ws_id}/stats", headers=viewer)
    assert empty.status_code == 200, empty.text
    body = empty.json()
    assert body["workspace_id"] == ws_id
    assert body["plan"] == "pro"
    assert body["member_count"] == 3
    assert body["document_count"] == 0
    assert body["chunk_count"] == 0
    assert body["task_count"] == 0
    assert body["memory_count"] == 0

    async with TestSessionLocal() as session:
        doc = Document(
            workspace_id=ws_id,
            title="Title deed.pdf",
            type="pdf",
            status=DocumentStatus.INDEXED,
        )
        session.add(doc)
        await session.flush()
        session.add_all(
            [
                Chunk(document_id=doc.id, content="clause one", chunk_index=0),
                Chunk(document_id=doc.id, content="clause two", chunk_index=1),
                Task(workspace_id=ws_id, title="Collect EC", status=TaskStatus.TODO),
                Task(workspace_id=ws_id, title="Close deal", status=TaskStatus.DONE),
                Report(workspace_id=ws_id, type="summary", content="ok"),
                Memory(
                    workspace_id=ws_id,
                    user_id=seed_test_users["editor"]["user"].id,
                    key="tone",
                    value="concise",
                    consent=True,
                ),
                Memory(
                    workspace_id=ws_id,
                    user_id=seed_test_users["editor"]["user"].id,
                    key="budget",
                    value="2 cr",
                    consent=False,
                ),
            ]
        )
        chat = ChatSession(workspace_id=ws_id, user_id=seed_test_users["editor"]["user"].id)
        session.add(chat)
        await session.flush()
        session.add_all(
            [
                Message(session_id=chat.id, role="user", content="hi"),
                Message(session_id=chat.id, role="assistant", content="hello"),
            ]
        )
        await session.commit()

    res = await async_client.get(f"{WS}/{ws_id}/stats", headers=editor)
    assert res.status_code == 200, res.text
    stats = res.json()
    assert stats["document_count"] == 1
    assert stats["indexed_document_count"] == 1
    assert stats["chunk_count"] == 2
    assert stats["task_count"] == 2
    assert stats["open_task_count"] == 1
    assert stats["report_count"] == 1
    assert stats["memory_count"] == 2
    assert stats["consented_memory_count"] == 1
    assert stats["chat_session_count"] == 1
    assert stats["message_count"] == 2
    # The transcript counter joins through documents, so a plain PDF adds none.
    assert stats["transcript_count"] == 0


async def test_counters_never_cross_the_tenant_boundary(
    async_client: AsyncClient, seed_test_users: dict
):
    first_ws = seed_test_users["workspace_id"]
    editor = {"Authorization": f"Bearer {seed_test_users['editor']['token']}"}
    owner = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}

    other = await async_client.post(
        "/api/v1/workspaces", json={"name": "Other Tenant"}, headers=owner
    )
    assert other.status_code == 201, other.text
    other_ws = other.json()["id"]

    async with TestSessionLocal() as session:
        session.add_all(
            [
                Document(workspace_id=other_ws, title="theirs.pdf", type="pdf"),
                Task(workspace_id=other_ws, title="their task"),
            ]
        )
        await session.commit()

    mine = (await async_client.get(f"{WS}/{first_ws}/stats", headers=editor)).json()
    assert mine["document_count"] == 0
    assert mine["task_count"] == 0

    theirs = (await async_client.get(f"{WS}/{other_ws}/stats", headers=owner)).json()
    assert theirs["document_count"] == 1
    assert theirs["task_count"] == 1
    assert theirs["member_count"] == 1

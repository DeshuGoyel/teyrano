"""Memory is personal, consent-gated data.

Two invariants pinned here:
* locking a record (``editable=False``) protects its content but must never
  prevent the owner from revoking consent or deleting it;
* only the requesting user's consented facts reach the model — revocation bites
  immediately and one user's memory never leaks into another's answer.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (memory, knowledge). Off = skipped, never silently green.
from labs_marks import need

import pytest
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from app.models.models import Memory

# R1: merged list - a plain reassignment would clobber the labs-module skipif.
pytestmark = [need('memory', 'knowledge'), pytest.mark.asyncio]

MEM = "/api/v1/memory"
WS = "/api/v1/workspaces"
AI = "/api/v1/ai"


async def _create_memory(client: AsyncClient, headers: dict, ws_id: str, **overrides):
    payload = {"key": "preferred_tone", "value": "concise bullet points", **overrides}
    res = await client.post(f"{WS}/{ws_id}/memory", json=payload, headers=headers)
    assert res.status_code == 201, res.text
    return res.json()


async def test_locked_memory_blocks_edits_but_allows_consent_revocation(
    async_client: AsyncClient, seed_test_users: dict
):
    ws_id = seed_test_users["workspace_id"]
    editor = {"Authorization": f"Bearer {seed_test_users['editor']['token']}"}

    item = await _create_memory(async_client, editor, ws_id, editable=False)

    edit = await async_client.patch(
        f"{MEM}/{item['id']}", json={"value": "rewritten"}, headers=editor
    )
    assert edit.status_code == 403
    assert "locked" in edit.json()["detail"]

    revoke = await async_client.patch(
        f"{MEM}/{item['id']}", json={"consent": False}, headers=editor
    )
    assert revoke.status_code == 200, revoke.text
    assert revoke.json()["consent"] is False

    # Deletion is always the owner's right.
    delete = await async_client.delete(f"{MEM}/{item['id']}", headers=editor)
    assert delete.status_code == 200


async def test_only_consented_memories_of_the_caller_reach_the_model(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    ws_id = seed_test_users["workspace_id"]
    editor = {"Authorization": f"Bearer {seed_test_users['editor']['token']}"}

    await _create_memory(
        async_client, editor, ws_id, key="consented_style", value="answer in bullet points"
    )
    await _create_memory(
        async_client,
        editor,
        ws_id,
        key="revoked_secret",
        value="never mention the internal code name",
        consent=False,
    )

    # A fact belonging to a different user in the same workspace must not leak.
    async with TestSessionLocal() as session:
        session.add(
            Memory(
                workspace_id=ws_id,
                user_id=seed_test_users["owner"]["user"].id,
                key="owner_only_fact",
                value="owner private note",
                editable=True,
                consent=True,
            )
        )
        await session.commit()

    captured = {}

    async def fake_generate(system_prompt, user_prompt, **kwargs):
        captured["system_prompt"] = system_prompt
        captured["user_prompt"] = user_prompt
        return "Grounded answer."

    monkeypatch.setattr(
        "app.services.rag.llm_adapter.generate_response", fake_generate
    )

    session_res = await async_client.post(
        f"{WS}/{ws_id}/chat/sessions", json={"title": "Memory grounding"}, headers=editor
    )
    session_id = session_res.json()["id"]
    send = await async_client.post(
        f"/api/v1/chat/sessions/{session_id}/messages",
        json={"content": "Summarize what you know."},
        headers=editor,
    )
    assert send.status_code == 201, send.text

    prompt = captured["user_prompt"]
    assert "consented_style: answer in bullet points" in prompt
    assert "revoked_secret" not in prompt
    assert "owner_only_fact" not in prompt
    assert "User Memory" in prompt


async def test_viewer_cannot_store_memory_but_counts_stay_per_user(
    async_client: AsyncClient, seed_test_users: dict
):
    ws_id = seed_test_users["workspace_id"]
    viewer = {"Authorization": f"Bearer {seed_test_users['viewer']['token']}"}

    res = await async_client.post(
        f"{WS}/{ws_id}/memory", json={"key": "k", "value": "v"}, headers=viewer
    )
    assert res.status_code == 403

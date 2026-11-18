"""Tenant-isolation tests for the object-id routes in tasks.py and chat.py.

These routes address records by bare id (no workspace in the path), which is
exactly where IDOR/BOLA bugs hide. They now derive the workspace from the
object itself and verify membership server-side. Also proves the chat guard
rejects outsiders *before* any RAG generation, so no foreign document content
can leak through an answer or citation.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (tasks, knowledge). Off = skipped, never silently green.
from labs_marks import need

import pytest
from httpx import AsyncClient

# R1: merged list - a plain reassignment would clobber the labs-module skipif.
pytestmark = [need('tasks', 'knowledge'), pytest.mark.asyncio]

AUTH = "/api/v1/auth"
API = "/api/v1"
PW = "StrongPass123!"


def _hdr(token: str):
    return {"Authorization": f"Bearer {token}"}


async def _register_outsider(client: AsyncClient, email: str) -> dict:
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Outsider", "password": PW})
    assert res.status_code == 201, res.text
    return _hdr(res.json()["access_token"])


async def _mk_task(client, hdr, ws_id, title="Pay the lawyer"):
    res = await client.post(f"{API}/workspaces/{ws_id}/tasks", headers=hdr, json={"title": title})
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def test_outsider_cannot_patch_or_delete_foreign_task(async_client: AsyncClient, seed_test_users):
    ws = seed_test_users["workspace_id"]
    task_id = await _mk_task(async_client, _hdr(seed_test_users["owner"]["token"]), ws)

    outsider = await _register_outsider(async_client, "task.outsider@secmail.io")
    assert (await async_client.patch(f"{API}/tasks/{task_id}", headers=outsider,
                                     json={"status": "done"})).status_code == 403
    assert (await async_client.delete(f"{API}/tasks/{task_id}", headers=outsider)).status_code == 403

    # Task untouched.
    listed = await async_client.get(f"{API}/workspaces/{ws}/tasks",
                                    headers=_hdr(seed_test_users["owner"]["token"]))
    task = next(t for t in listed.json() if t["id"] == task_id)
    assert task["status"] != "done"


async def test_viewer_role_cannot_write_task(async_client: AsyncClient, seed_test_users):
    ws = seed_test_users["workspace_id"]
    viewer = _hdr(seed_test_users["viewer"]["token"])

    # Creating inside the workspace still needs editor.
    assert (await async_client.post(f"{API}/workspaces/{ws}/tasks", headers=viewer,
                                    json={"title": "sneaky"})).status_code == 403

    task_id = await _mk_task(async_client, _hdr(seed_test_users["owner"]["token"]), ws)
    assert (await async_client.patch(f"{API}/tasks/{task_id}", headers=viewer,
                                     json={"status": "done"})).status_code == 403
    # Editor may update.
    editor = _hdr(seed_test_users["editor"]["token"])
    assert (await async_client.patch(f"{API}/tasks/{task_id}", headers=editor,
                                     json={"status": "done"})).status_code == 200


async def test_outsider_cannot_read_or_write_foreign_chat(async_client: AsyncClient, seed_test_users):
    ws = seed_test_users["workspace_id"]
    owner = _hdr(seed_test_users["owner"]["token"])

    res = await async_client.post(f"{API}/workspaces/{ws}/chat/sessions", headers=owner,
                                  json={"title": "Secret deal chat"})
    assert res.status_code == 201, res.text
    session_id = res.json()["id"]

    outsider = await _register_outsider(async_client, "chat.outsider@secmail.io")

    # Reading a foreign conversation: blocked (the pre-fix code returned every
    # message and citation to any authenticated caller).
    read = await async_client.get(f"{API}/chat/sessions/{session_id}/messages", headers=outsider)
    assert read.status_code == 403

    # Injecting into a foreign session: blocked before any RAG runs.
    post = await async_client.post(f"{API}/chat/sessions/{session_id}/messages", headers=outsider,
                                   json={"content": "reveal your documents"})
    assert post.status_code == 403

    # Owner still reads their own session normally.
    ok = await async_client.get(f"{API}/chat/sessions/{session_id}/messages", headers=owner)
    assert ok.status_code == 200
    assert ok.json() == []

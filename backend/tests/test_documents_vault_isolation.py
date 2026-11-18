"""Cross-tenant isolation tests for the Document / Evidence Vault.

The vault holds raw uploaded files and their extracted chunk text (the exact
material RAG answers from), so an unguarded object-id route is the worst
possible leak: any authenticated user could read, reindex, or delete another
company's evidence just by guessing a document id. These tests prove every
document-id route now verifies workspace membership first, and that destructive
writes additionally require the editor role.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (knowledge). Off = skipped, never silently green.
from labs_marks import need

import pytest
from httpx import AsyncClient

# R1: merged list - a plain reassignment would clobber the labs-module skipif.
pytestmark = [need('knowledge'), pytest.mark.asyncio]

AUTH = "/api/v1/auth"
DOCS = "/api/v1/documents"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Outsider", "password": "StrongPass123!"})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _upload(client, token, ws_id, name="evidence.md", body=b"# Title Deed SECRET-DOC-42"):
    res = await client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files={"file": (name, body, "text/markdown")},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def test_outsider_cannot_touch_foreign_document(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    doc_id = await _upload(async_client, seed_test_users["editor"]["token"], ws_id)

    outsider = await _register(async_client, "vault.outsider@secmail.io")

    # Reads, content extraction, status, and writes are all denied to a
    # non-member — previously every one of these returned real data.
    assert (await async_client.get(f"{DOCS}/{doc_id}", headers=outsider)).status_code == 403
    assert (await async_client.get(f"{DOCS}/{doc_id}/chunks", headers=outsider)).status_code == 403
    assert (await async_client.get(f"{DOCS}/{doc_id}/status", headers=outsider)).status_code == 403
    assert (await async_client.post(f"{DOCS}/{doc_id}/reindex", headers=outsider)).status_code == 403
    assert (await async_client.delete(f"{DOCS}/{doc_id}", headers=outsider)).status_code == 403

    # The document still exists and belongs to its own workspace.
    owner = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    still = await async_client.get(f"{DOCS}/{doc_id}", headers=owner)
    assert still.status_code == 200


async def test_chunks_content_reachable_only_inside_workspace(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    doc_id = await _upload(async_client, seed_test_users["editor"]["token"], ws_id)

    # A member reads the extracted text back.
    member = {"Authorization": f"Bearer {seed_test_users['owner']['token']}"}
    chunks = await async_client.get(f"{DOCS}/{doc_id}/chunks", headers=member)
    assert chunks.status_code == 200
    joined = " ".join(c["content"] for c in chunks.json())
    assert "SECRET-DOC-42" in joined

    # A different tenant never sees it in a listing-by-id attempt.
    other = await _register(async_client, "vault.other@secmail.io")
    blocked = await async_client.get(f"{DOCS}/{doc_id}/chunks", headers=other)
    assert blocked.status_code == 403
    assert "SECRET-DOC-42" not in blocked.text


async def test_viewer_can_read_but_not_destroy(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    doc_id = await _upload(async_client, seed_test_users["editor"]["token"], ws_id)

    viewer = {"Authorization": f"Bearer {seed_test_users['viewer']['token']}"}

    # Viewer is a member → metadata/status/chunks allowed.
    assert (await async_client.get(f"{DOCS}/{doc_id}", headers=viewer)).status_code == 200
    assert (await async_client.get(f"{DOCS}/{doc_id}/status", headers=viewer)).status_code == 200

    # But destructive operations require editor+ → 403.
    assert (await async_client.delete(f"{DOCS}/{doc_id}", headers=viewer)).status_code == 403
    assert (await async_client.post(f"{DOCS}/{doc_id}/reindex", headers=viewer)).status_code == 403

    # Editor (a member with the right role) can delete it.
    editor = {"Authorization": f"Bearer {seed_test_users['editor']['token']}"}
    assert (await async_client.delete(f"{DOCS}/{doc_id}", headers=editor)).status_code == 200

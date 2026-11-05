"""Provenance of AI output.

These tests lock the behaviour that replaced the old silent-mock fallback: when no
model could produce an answer, every layer says so instead of inventing one.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (knowledge, tasks, reports). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('knowledge', 'tasks', 'reports')
from httpx import AsyncClient

import app.services.llm_adapter as adapters
from app.services.llm_adapter import LLMAdapter, llm_adapter, embedding_adapter
import pytest


def _hdr(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


async def _mk_session(async_client: AsyncClient, ws_id: str, token: str) -> str:
    res = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/chat/sessions",
        json={"title": "Provenance"},
        headers=_hdr(token),
    )
    assert res.status_code == 201, res.text
    return res.json()["id"]


@pytest.mark.asyncio
async def test_chat_reports_unavailable_provider_instead_of_fabricating(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    ws_id = seed_test_users["workspace_id"]
    owner = seed_test_users["owner"]["token"]
    session_id = await _mk_session(async_client, ws_id, owner)

    monkeypatch.setattr(llm_adapter, "provider", "openai")
    monkeypatch.setattr(llm_adapter, "openai_key", "sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("provider down")

    monkeypatch.setattr(adapters, "_post_json", boom)

    res = await async_client.post(
        f"/api/v1/chat/sessions/{session_id}/messages",
        json={"content": "What is the escrow schedule?"},
        headers=_hdr(owner),
    )
    assert res.status_code == 201, res.text
    msg = res.json()

    assert msg["ai_generated"] is False
    assert msg["model_provider"] == "openai"
    # The old bug: a canned paragraph claiming "All citations are verified".
    assert msg["citations"] == []
    assert "No answer was generated" in msg["content"]
    assert "provider down" in msg["content"]
    for fabricated in ("Extracted key insight", "citations are verified"):
        assert fabricated not in msg["content"]


@pytest.mark.asyncio
async def test_provenance_survives_a_reload(async_client: AsyncClient, seed_test_users: dict, monkeypatch):
    """A badge derived only from the POST response would disappear on refresh, and
    the same message would then be presented as a normal answer."""
    ws_id = seed_test_users["workspace_id"]
    owner = seed_test_users["owner"]["token"]
    session_id = await _mk_session(async_client, ws_id, owner)

    monkeypatch.setattr(llm_adapter, "provider", "ollama")

    async def boom(*args, **kwargs):
        raise RuntimeError("ollama not running")

    monkeypatch.setattr(adapters, "_post_json", boom)

    sent = await async_client.post(
        f"/api/v1/chat/sessions/{session_id}/messages",
        json={"content": "Summarize my documents."},
        headers=_hdr(owner),
    )
    assert sent.status_code == 201, sent.text

    history = await async_client.get(
        f"/api/v1/chat/sessions/{session_id}/messages", headers=_hdr(owner)
    )
    assert history.status_code == 200
    assistant = [m for m in history.json() if m["role"] == "assistant"]
    assert len(assistant) == 1
    assert assistant[0]["ai_generated"] is False
    assert assistant[0]["citations"] == []


@pytest.mark.asyncio
async def test_development_mock_provider_is_labelled_not_presented_as_ai(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    ws_id = seed_test_users["workspace_id"]
    owner = seed_test_users["owner"]["token"]
    session_id = await _mk_session(async_client, ws_id, owner)

    monkeypatch.setattr(llm_adapter, "provider", "mock")

    res = await async_client.post(
        f"/api/v1/chat/sessions/{session_id}/messages",
        json={"content": "Anything at all?"},
        headers=_hdr(owner),
    )
    assert res.status_code == 201, res.text
    msg = res.json()
    assert msg["ai_generated"] is False
    assert msg["content"].startswith(LLMAdapter.DEV_MARKER)
    assert msg["citations"] == []


@pytest.mark.asyncio
async def test_real_provider_answer_is_credited_with_citations(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    """The other direction matters too: when a model did answer from retrieved
    chunks, that must be recorded, or the badge becomes a permanent apology."""
    ws_id = seed_test_users["workspace_id"]
    editor = seed_test_users["editor"]["token"]
    owner = seed_test_users["owner"]["token"]

    upload = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files={"file": ("escrow.md", b"Escrow releases 30 days after registration.", "text/markdown")},
        headers=_hdr(editor),
    )
    assert upload.status_code == 201, upload.text

    session_id = await _mk_session(async_client, ws_id, owner)
    monkeypatch.setattr(llm_adapter, "provider", "openai")
    monkeypatch.setattr(llm_adapter, "openai_key", "sk-test")

    async def ok(url, *, payload, headers=None, timeout, retries):
        return {"choices": [{"message": {"content": "Escrow releases 30 days after registration [Source 1]."}}]}

    monkeypatch.setattr(adapters, "_post_json", ok)

    res = await async_client.post(
        f"/api/v1/chat/sessions/{session_id}/messages",
        json={"content": "When does escrow release?"},
        headers=_hdr(owner),
    )
    assert res.status_code == 201, res.text
    msg = res.json()
    assert msg["ai_generated"] is True
    assert msg["model_provider"] == "openai"
    assert len(msg["citations"]) >= 1
    assert msg["citations"][0]["document_title"] == "escrow.md"


@pytest.mark.asyncio
async def test_report_generation_fails_loudly_and_stores_nothing(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    ws_id = seed_test_users["workspace_id"]
    editor = seed_test_users["editor"]["token"]

    monkeypatch.setattr(llm_adapter, "provider", "openai")
    monkeypatch.setattr(llm_adapter, "openai_key", "sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("quota exceeded")

    monkeypatch.setattr(adapters, "_post_json", boom)

    res = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/reports",
        json={"type": "executive", "format": "markdown", "prompt_focus": "Q3"},
        headers=_hdr(editor),
    )
    assert res.status_code == 503, res.text
    assert "quota exceeded" in res.json()["detail"]
    assert "not be generated" in res.json()["detail"]

    listed = await async_client.get(f"/api/v1/workspaces/{ws_id}/reports", headers=_hdr(editor))
    assert listed.status_code == 200
    assert listed.json() == []


@pytest.mark.asyncio
async def test_task_extraction_fails_loudly_rather_than_creating_a_fake_summary(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    ws_id = seed_test_users["workspace_id"]
    owner = seed_test_users["owner"]["token"]
    session_id = await _mk_session(async_client, ws_id, owner)

    monkeypatch.setattr(llm_adapter, "provider", "mock")
    sent = await async_client.post(
        f"/api/v1/chat/sessions/{session_id}/messages",
        json={"content": "Call the seller about the NOC before Friday"},
        headers=_hdr(owner),
    )
    assert sent.status_code == 201, sent.text
    msg_id = sent.json()["id"]

    monkeypatch.setattr(llm_adapter, "provider", "openai")
    monkeypatch.setattr(llm_adapter, "openai_key", "sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("provider down")

    monkeypatch.setattr(adapters, "_post_json", boom)

    res = await async_client.post(
        f"/api/v1/tasks/generate-from-message/{msg_id}", headers=_hdr(owner)
    )
    assert res.status_code == 503, res.text
    assert "Task could not be extracted" in res.json()["detail"]


@pytest.mark.asyncio
async def test_embedding_failure_marks_document_failed_instead_of_indexing_garbage(
    async_client: AsyncClient, seed_test_users: dict, monkeypatch
):
    """The bug: a pseudo-random vector was stored on provider failure, so the
    document reported INDEXED while semantic search on it was meaningless."""
    ws_id = seed_test_users["workspace_id"]
    editor = seed_test_users["editor"]["token"]

    monkeypatch.setattr(embedding_adapter, "provider", "openai")
    monkeypatch.setattr(embedding_adapter, "openai_key", "sk-test")

    async def boom(*args, **kwargs):
        raise RuntimeError("embeddings unavailable")

    monkeypatch.setattr(adapters, "_post_json", boom)

    upload = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files={"file": ("broken.md", b"Some extractable text for chunking.", "text/markdown")},
        headers=_hdr(editor),
    )
    assert upload.status_code == 201, upload.text
    doc_id = upload.json()["id"]

    doc = await async_client.get(
        f"/api/v1/workspaces/{ws_id}/documents", headers=_hdr(editor)
    )
    assert doc.status_code == 200
    row = [d for d in doc.json() if d["id"] == doc_id][0]
    assert row["status"] == "failed"
    assert "embeddings unavailable" in (row["error_message"] or "")

    chunks = await async_client.get(
        f"/api/v1/documents/{doc_id}/chunks", headers=_hdr(editor)
    )
    assert chunks.status_code == 200
    # No chunk was persisted, so nothing can be retrieved from a bogus vector.
    assert chunks.json() == []

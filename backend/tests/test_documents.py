
# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (knowledge). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('knowledge')
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_document_upload_and_listing(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    editor_token = seed_test_users["editor"]["token"]
    viewer_token = seed_test_users["viewer"]["token"]

    # 1. Viewer trying to upload -> 403 Forbidden
    files = {"file": ("notes.txt", b"Test note content for viewer test.", "text/plain")}
    res_viewer = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files=files,
        headers={"Authorization": f"Bearer {viewer_token}"},
    )
    assert res_viewer.status_code == 403

    # 2. Editor uploading valid markdown document -> 201 Created
    files_editor = {
        "file": (
            "knowledge.md",
            b"# TEYRANO System Guidelines\nThis document describes system guidelines and protocols.",
            "text/markdown",
        )
    }
    res_upload = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files=files_editor,
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert res_upload.status_code == 201
    doc_data = res_upload.json()
    assert doc_data["title"] == "knowledge.md"
    assert doc_data["type"] == "md"
    doc_id = doc_data["id"]

    # 3. Viewer can list documents -> 200 OK
    res_list = await async_client.get(
        f"/api/v1/workspaces/{ws_id}/documents",
        headers={"Authorization": f"Bearer {viewer_token}"},
    )
    assert res_list.status_code == 200
    docs = res_list.json()
    assert len(docs) >= 1
    assert any(d["id"] == doc_id for d in docs)


@pytest.mark.asyncio
async def test_invalid_file_extension(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    editor_token = seed_test_users["editor"]["token"]

    files = {"file": ("malware.exe", b"binary content", "application/octet-stream")}
    res = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files=files,
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert res.status_code == 400
    assert "Unsupported file format" in res.json()["detail"]


@pytest.mark.asyncio
async def test_html_upload_indexes_extracted_text(async_client: AsyncClient, seed_test_users: dict):
    """HTML uploads are stripped of script/style and the visible text is indexed."""
    ws_id = seed_test_users["workspace_id"]
    editor_token = seed_test_users["editor"]["token"]

    html_bytes = (
        b"<html><head><style>.x{color:red}</style></head>"
        b"<body><script>var secret='SHOULD_NOT_APPEAR';</script>"
        b"<h1>Registry Verified</h1><p>Escrow releases only when checks pass.</p>"
        b"</body></html>"
    )
    files = {"file": ("page.html", html_bytes, "text/html")}
    res = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files=files,
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert res.status_code == 201
    doc = res.json()
    assert doc["type"] == "html"

    chunks_res = await async_client.get(
        f"/api/v1/documents/{doc['id']}/chunks",
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert chunks_res.status_code == 200
    joined = " ".join(c["content"] for c in chunks_res.json())
    assert "Registry Verified" in joined
    assert "Escrow releases" in joined
    assert "SHOULD_NOT_APPEAR" not in joined
    assert "color:red" not in joined


@pytest.mark.asyncio
async def test_csv_upload_indexes_flattened_text(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    editor_token = seed_test_users["editor"]["token"]

    csv_bytes = b"agent,city\nRavi,Dubai\nMeera,Mumbai\n"
    res = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files={"file": ("agents.csv", csv_bytes, "text/csv")},
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert res.status_code == 201
    doc = res.json()
    assert doc["type"] == "csv"

    chunks_res = await async_client.get(
        f"/api/v1/documents/{doc['id']}/chunks",
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    joined = " ".join(c["content"] for c in chunks_res.json())
    assert "agent: Ravi" in joined
    assert "city: Dubai" in joined


@pytest.mark.asyncio
async def test_reindex_preserves_real_content(async_client: AsyncClient, seed_test_users: dict):
    """Regression: reindex must rebuild from the stored original, not dummy bytes."""
    ws_id = seed_test_users["workspace_id"]
    editor_token = seed_test_users["editor"]["token"]

    content = b"# Distinct Marker QUANTUM-FOX-9\nCross-border escrow guidance."
    res = await async_client.post(
        f"/api/v1/workspaces/{ws_id}/documents/upload",
        files={"file": ("guide.md", content, "text/markdown")},
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert res.status_code == 201
    doc_id = res.json()["id"]

    reindex_res = await async_client.post(
        f"/api/v1/documents/{doc_id}/reindex",
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    assert reindex_res.status_code == 200

    chunks_res = await async_client.get(
        f"/api/v1/documents/{doc_id}/chunks",
        headers={"Authorization": f"Bearer {editor_token}"},
    )
    joined = " ".join(c["content"] for c in chunks_res.json())
    assert "QUANTUM-FOX-9" in joined
    assert "Reindexed document content refresh" not in joined

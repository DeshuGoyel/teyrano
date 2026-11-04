"""YouTube transcripts are tenant data: read requires membership in the owning
workspace, reprocess is an editor-only mutation, and listing must expose the
parent document metadata the UI renders."""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (youtube). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('youtube')

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select

from app.core.security import create_access_token
from app.models.models import Document, DocumentStatus, Job, Transcript, User
from tests.conftest import TestSessionLocal


async def _seed_transcript(workspace_id: str) -> tuple[str, str]:
    async with TestSessionLocal() as session:
        doc = Document(
            workspace_id=workspace_id,
            title="RAG Deep Dive",
            type="youtube",
            source_url="https://www.youtube.com/watch?v=abc123",
            status=DocumentStatus.INDEXED,
        )
        session.add(doc)
        await session.flush()
        transcript = Transcript(
            document_id=doc.id,
            video_url="https://www.youtube.com/watch?v=abc123",
            language="en",
            status=DocumentStatus.INDEXED,
        )
        session.add(transcript)
        await session.commit()
        return transcript.id, doc.id


async def _seed_outsider() -> str:
    async with TestSessionLocal() as session:
        outsider = User(
            email="outsider@teyrano.example",
            name="Outside Tenant",
            password_hash="not-used-by-token-auth",
        )
        session.add(outsider)
        await session.commit()
        return create_access_token(outsider.id)


@pytest.mark.asyncio
async def test_youtube_detail_requires_workspace_membership(
    async_client: AsyncClient, seed_test_users: dict
):
    transcript_id, _ = await _seed_transcript(seed_test_users["workspace_id"])
    outsider_token = await _seed_outsider()

    res_outsider = await async_client.get(
        f"/api/v1/youtube/{transcript_id}",
        headers={"Authorization": f"Bearer {outsider_token}"},
    )
    assert res_outsider.status_code == 403

    res_member = await async_client.get(
        f"/api/v1/youtube/{transcript_id}",
        headers={"Authorization": f"Bearer {seed_test_users['viewer']['token']}"},
    )
    assert res_member.status_code == 200
    assert res_member.json()["document"]["title"] == "RAG Deep Dive"


@pytest.mark.asyncio
async def test_youtube_reprocess_is_member_and_editor_only(
    async_client: AsyncClient, seed_test_users: dict
):
    transcript_id, _ = await _seed_transcript(seed_test_users["workspace_id"])
    outsider_token = await _seed_outsider()

    # Cross-tenant write attempt must not queue work.
    res_outsider = await async_client.post(
        f"/api/v1/youtube/{transcript_id}/reprocess",
        headers={"Authorization": f"Bearer {outsider_token}"},
    )
    assert res_outsider.status_code == 403

    async with TestSessionLocal() as session:
        jobs = (
            await session.execute(
                select(func.count()).select_from(Job).where(Job.type == "reprocess_youtube")
            )
        ).scalar_one()
    assert jobs == 0

    # Members without write rights cannot queue reprocessing either.
    res_viewer = await async_client.post(
        f"/api/v1/youtube/{transcript_id}/reprocess",
        headers={"Authorization": f"Bearer {seed_test_users['viewer']['token']}"},
    )
    assert res_viewer.status_code == 403

    res_editor = await async_client.post(
        f"/api/v1/youtube/{transcript_id}/reprocess",
        headers={"Authorization": f"Bearer {seed_test_users['editor']['token']}"},
    )
    assert res_editor.status_code == 200
    assert res_editor.json()["status"] == "pending"


@pytest.mark.asyncio
async def test_youtube_list_includes_parent_document(
    async_client: AsyncClient, seed_test_users: dict
):
    await _seed_transcript(seed_test_users["workspace_id"])

    res = await async_client.get(
        f"/api/v1/workspaces/{seed_test_users['workspace_id']}/youtube",
        headers={"Authorization": f"Bearer {seed_test_users['viewer']['token']}"},
    )
    assert res.status_code == 200
    items = res.json()
    assert len(items) == 1
    assert items[0]["document"]["title"] == "RAG Deep Dive"
    assert items[0]["document"]["status"] == "indexed"

"""ai-honesty invariant 5: an indexing failure must be visible AND clean.

"If embeddings fail, the document is status=failed with error_message set, and no
chunk is persisted." Two real ways indexing dies mid-flight, both of which must
leave the database exactly as honest as the FAILED status claims:

  * a provider that returns vectors for the first chunk and then breaks (network
    flake / rate limit partway through a batch) must not leave that one orphan
    chunk behind - a lone indexed chunk on a FAILED document makes retrieval read
    a partial document as if it were whole;
  * a reindex whose embedding fails must not destroy the good chunks it already
    had. Cleaning the old index and rebuilding are one unit: if the rebuild fails,
    the old index has to survive, or a transient outage silently empties the vault.

These pin that atomicity at the service layer, against a real (SQLite) session,
with the embedding adapter as the only seam being controlled.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (knowledge). Off = skipped, never silently green.
from labs_marks import need

pytestmark = need('knowledge')

import pytest
from sqlalchemy.future import select

from app.models.models import Chunk, Document, DocumentStatus, Job, JobStatus
from app.services import ingestion
from app.services.llm_adapter import EmbeddingUnavailableError
from tests.conftest import TestSessionLocal

# 600 words -> two chunks at the default chunk_size=500/overlap=50.
_TWO_CHUNK_TEXT = ("alpha " * 600).encode()


async def _seed_doc_and_job(session, workspace_id: str):
    doc = Document(
        workspace_id=workspace_id,
        title="flaky.md",
        type="md",
        status=DocumentStatus.PENDING,
        checksum="abc123",
        file_size=len(_TWO_CHUNK_TEXT),
    )
    session.add(doc)
    await session.commit()
    job = Job(
        type="ingest_document",
        status=JobStatus.QUEUED,
        progress=0,
        metadata_info={"document_id": doc.id},
    )
    session.add(job)
    await session.commit()
    return doc, job


async def _chunk_count(session, document_id: str) -> int:
    rows = (
        await session.execute(select(Chunk).where(Chunk.document_id == document_id))
    ).scalars().all()
    return len(rows)


@pytest.mark.asyncio
async def test_partial_embedding_failure_persists_no_orphan_chunk(
    seed_test_users, monkeypatch
):
    ws = seed_test_users["workspace_id"]
    calls = {"n": 0}

    async def succeed_then_fail(text):
        calls["n"] += 1
        if calls["n"] >= 2:  # first chunk embeds, the second breaks mid-batch
            raise EmbeddingUnavailableError("openai", "connection reset mid-batch")
        return [0.11, 0.22, 0.33]

    monkeypatch.setattr(ingestion.embedding_adapter, "get_embedding", succeed_then_fail)

    async with TestSessionLocal() as session:
        doc, job = await _seed_doc_and_job(session, ws)

        with pytest.raises(EmbeddingUnavailableError):
            await ingestion.index_document_content(session, doc, _TWO_CHUNK_TEXT, job)

        # Invariant 5: nothing is half-indexed behind the FAILED banner.
        assert await _chunk_count(session, doc.id) == 0

        fresh = (
            await session.execute(select(Document).where(Document.id == doc.id))
        ).scalar_one()
        assert fresh.status == DocumentStatus.FAILED
        assert fresh.error_message  # the reason is recorded, not swallowed


@pytest.mark.asyncio
async def test_reindex_failure_preserves_the_previous_good_chunks(
    seed_test_users, monkeypatch
):
    ws = seed_test_users["workspace_id"]

    async def always_fail(text):
        raise EmbeddingUnavailableError("openai", "provider unreachable")

    monkeypatch.setattr(ingestion.embedding_adapter, "get_embedding", always_fail)

    async with TestSessionLocal() as session:
        doc, job = await _seed_doc_and_job(session, ws)
        # A previously-indexed chunk the vault is relying on.
        session.add(
            Chunk(
                document_id=doc.id,
                content="previously indexed trustworthy content",
                chunk_index=0,
                embedding=[0.5, 0.5, 0.5],
            )
        )
        await session.commit()
        assert await _chunk_count(session, doc.id) == 1

        with pytest.raises(EmbeddingUnavailableError):
            await ingestion.index_document_content(session, doc, _TWO_CHUNK_TEXT, job)

        # The failed rebuild must not have emptied the vault.
        assert await _chunk_count(session, doc.id) == 1

        fresh = (
            await session.execute(select(Document).where(Document.id == doc.id))
        ).scalar_one()
        assert fresh.status == DocumentStatus.FAILED

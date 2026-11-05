"""YouTube ingestion must never invent a transcript.

`fetch_youtube_transcript_data` used to catch every failure - no captions, private
or deleted video, bad id, network error - and hand back a canned, plausible-looking
transcript about vector-search architectures. The pipeline then embedded and marked
it INDEXED with real-looking timestamps and citations, so a video the system could
not read came back as a confident, citable transcript on a subject it never
mentioned (ai-honesty invariant 1: no silent fallback; the "fabricated answer
wearing real sources" trap).

These cases pin that an unfetchable transcript is now an honest FAILED - with no
partial chunks left behind (invariant 5) - and that a genuinely fetched transcript
still indexes correctly, so the fix did not simply break the feature.
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (youtube). Off = skipped, never silently green.
from labs_marks import need

import pytest
from sqlalchemy.future import select

from app.models.models import Chunk, Document, DocumentStatus, Job, JobStatus, Transcript
from app.services import youtube as yt
from app.services.llm_adapter import EmbeddingUnavailableError, ProviderError

# R1: merged list - a plain reassignment would clobber the labs-module skipif.
pytestmark = [need('youtube'), pytest.mark.asyncio]


async def _seed_video(workspace_id: str, url: str = "https://youtu.be/abc123"):
    from tests.conftest import TestSessionLocal

    async with TestSessionLocal() as session:
        doc = Document(
            workspace_id=workspace_id, title="Some Video", type="youtube",
            source_url=url, status=DocumentStatus.PENDING,
        )
        session.add(doc)
        await session.flush()
        tr = Transcript(
            document_id=doc.id, video_url=url, language="en",
            status=DocumentStatus.PENDING,
        )
        session.add(tr)
        await session.flush()
        job = Job(
            type="fetch_youtube", status=JobStatus.QUEUED, progress=0,
            metadata_info={"document_id": doc.id, "transcript_id": tr.id},
        )
        session.add(job)
        await session.commit()
        return session, doc.id, tr.id, job.id


async def _reload(session, doc_id, tr_id, job_id):
    doc = (await session.execute(select(Document).where(Document.id == doc_id))).scalar_one()
    tr = (await session.execute(select(Transcript).where(Transcript.id == tr_id))).scalar_one()
    job = (await session.execute(select(Job).where(Job.id == job_id))).scalar_one()
    chunks = (
        await session.execute(select(Chunk).where(Chunk.document_id == doc_id))
    ).scalars().all()
    return doc, tr, job, chunks


async def test_unfetchable_transcript_raises_instead_of_fabricating(monkeypatch):
    """The core honesty claim: no canned transcript is ever returned on failure."""
    import youtube_transcript_api as yta

    class BoomApi:
        @staticmethod
        def get_transcript(video_id, *a, **k):
            raise RuntimeError("no transcript available for this video")

    monkeypatch.setattr(yta, "YouTubeTranscriptApi", BoomApi)

    with pytest.raises(ProviderError):
        await yt.fetch_youtube_transcript_data("abc123")


async def test_failed_transcript_marks_document_failed_with_no_chunks(
    seed_test_users, monkeypatch
):
    ws = seed_test_users["workspace_id"]

    async def raise_unavailable(video_id):
        raise yt.TranscriptUnavailableError(video_id, "video has no captions")

    monkeypatch.setattr(yt, "fetch_youtube_transcript_data", raise_unavailable)

    session, doc_id, tr_id, job_id = await _seed_video(ws)
    try:
        doc = (await session.execute(select(Document).where(Document.id == doc_id))).scalar_one()
        tr = (await session.execute(select(Transcript).where(Transcript.id == tr_id))).scalar_one()
        job = (await session.execute(select(Job).where(Job.id == job_id))).scalar_one()

        with pytest.raises(ProviderError):
            await yt.process_youtube_ingestion(session, doc, tr, job)

        doc, tr, job, chunks = await _reload(session, doc_id, tr_id, job_id)
        assert doc.status == DocumentStatus.FAILED
        assert tr.status == DocumentStatus.FAILED
        assert job.status == JobStatus.FAILED
        assert doc.error_message  # the reason is recorded, not swallowed
        assert chunks == []  # nothing was indexed
    finally:
        await session.close()


async def test_mid_batch_embedding_failure_leaves_no_orphan_chunk(
    seed_test_users, monkeypatch
):
    """Invariant 5 applied to the youtube path: a provider that breaks partway
    through the embed loop must not leave one chunk behind on a FAILED row."""
    ws = seed_test_users["workspace_id"]

    snippets = [
        {"text": " ".join(f"w{i}" for i in range(120)), "start": 0.0, "duration": 30.0},
        {"text": " ".join(f"x{i}" for i in range(120)), "start": 30.0, "duration": 30.0},
    ]

    async def fake_fetch(video_id):
        return snippets

    calls = {"n": 0}

    async def succeed_then_fail(text):
        calls["n"] += 1
        if calls["n"] >= 2:
            raise EmbeddingUnavailableError("openai", "connection reset mid-batch")
        return [0.1, 0.2, 0.3]

    monkeypatch.setattr(yt, "fetch_youtube_transcript_data", fake_fetch)
    monkeypatch.setattr(yt.embedding_adapter, "get_embedding", succeed_then_fail)

    session, doc_id, tr_id, job_id = await _seed_video(ws)
    try:
        doc = (await session.execute(select(Document).where(Document.id == doc_id))).scalar_one()
        tr = (await session.execute(select(Transcript).where(Transcript.id == tr_id))).scalar_one()
        job = (await session.execute(select(Job).where(Job.id == job_id))).scalar_one()

        with pytest.raises(EmbeddingUnavailableError):
            await yt.process_youtube_ingestion(session, doc, tr, job)

        _, _, _, chunks = await _reload(session, doc_id, tr_id, job_id)
        assert chunks == []
    finally:
        await session.close()


async def test_successful_transcript_still_indexes(seed_test_users, monkeypatch):
    """The fix must not disable the feature: a real transcript still gets chunked,
    embedded and marked INDEXED with genuine content."""
    ws = seed_test_users["workspace_id"]

    snippets = [
        {"text": " ".join(f"alpha{i}" for i in range(120)), "start": 0.0, "duration": 30.0},
        {"text": " ".join(f"beta{i}" for i in range(120)), "start": 30.0, "duration": 30.0},
    ]

    async def fake_fetch(video_id):
        return snippets

    async def ok_embedding(text):
        return [0.1, 0.2, 0.3]

    monkeypatch.setattr(yt, "fetch_youtube_transcript_data", fake_fetch)
    monkeypatch.setattr(yt.embedding_adapter, "get_embedding", ok_embedding)

    session, doc_id, tr_id, job_id = await _seed_video(ws)
    try:
        doc = (await session.execute(select(Document).where(Document.id == doc_id))).scalar_one()
        tr = (await session.execute(select(Transcript).where(Transcript.id == tr_id))).scalar_one()
        job = (await session.execute(select(Job).where(Job.id == job_id))).scalar_one()

        total = await yt.process_youtube_ingestion(session, doc, tr, job)
        assert total >= 1

        doc, tr, job, chunks = await _reload(session, doc_id, tr_id, job_id)
        assert doc.status == DocumentStatus.INDEXED
        assert job.status == JobStatus.COMPLETED
        assert len(chunks) == total
        assert "alpha0" in chunks[0].content
    finally:
        await session.close()

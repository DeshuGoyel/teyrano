import asyncio
import re
import logging
from typing import Optional, List, Dict, Any
from urllib.parse import urlparse, parse_qs
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.models import Document, Transcript, Chunk, DocumentStatus, Job, JobStatus
from app.services.llm_adapter import embedding_adapter, ProviderError

logger = logging.getLogger(__name__)


class TranscriptUnavailableError(ProviderError):
    """A YouTube transcript could not be fetched. Subclasses ProviderError so the
    background worker treats it like any other unavailable provider: the source is
    named in the failure, and nothing is invented in its place."""


def extract_youtube_video_id(url: str) -> Optional[str]:
    """Extract 11-char YouTube ID from standard/short/embed URLs."""
    parsed = urlparse(url)
    if parsed.hostname in ("youtu.be", "www.youtu.be"):
        return parsed.path.lstrip("/")
    if parsed.hostname in ("youtube.com", "www.youtube.com", "m.youtube.com"):
        if parsed.path == "/watch":
            qs = parse_qs(parsed.query)
            return qs.get("v", [None])[0]
        elif parsed.path.startswith(("/embed/", "/v/", "/shorts/")):
            return parsed.path.split("/")[2]
    # Regex fallback
    match = re.search(r"(?:v=|\/)([0-9A-Za-z_-]{11}).*", url)
    return match.group(1) if match else None


async def fetch_youtube_transcript_data(video_id: str) -> List[Dict[str, Any]]:
    """Fetch timestamped transcript snippets via youtube_transcript_api.

    A transcript that cannot be fetched is an unavailable source, never a
    fabricated one (ai-honesty invariant 1). This used to hand back a canned,
    plausible-looking transcript on any failure (no captions, private/deleted video,
    bad id, network error) and the pipeline then embedded and INDEXED it against
    real-looking timestamps and citations - so a video the system could not read
    came back as a confident, citable transcript on a subject it never mentioned.
    Raise instead and let the caller record the failure honestly.

    Uses the instance API the installed 1.x library offers
    (``YouTubeTranscriptApi().fetch``); the static ``get_transcript`` this code
    once called no longer exists, which made every fetch fail. ``fetch`` is
    synchronous (requests under the hood), so it runs in a worker thread instead
    of blocking the event loop inside a BackgroundTask.
    """
    try:
        from youtube_transcript_api import YouTubeTranscriptApi

        def _fetch():
            return YouTubeTranscriptApi().fetch(video_id, languages=("en",))

        transcript = await asyncio.to_thread(_fetch)
        # Normalise to the dict shape the chunking pipeline reads.
        return [
            {"text": s.text, "start": s.start, "duration": s.duration}
            for s in transcript
        ]
    except Exception as e:
        logger.warning(f"Could not fetch transcript for {video_id}: {e}")
        raise TranscriptUnavailableError(video_id, str(e)) from e


async def process_youtube_ingestion(
    db: AsyncSession,
    document: Document,
    transcript_record: Transcript,
    job: Job,
) -> int:
    """Fetch transcript, chunk into timestamped segments, generate embeddings, and index."""
    try:
        document.status = DocumentStatus.PROCESSING
        transcript_record.status = DocumentStatus.PROCESSING
        job.status = JobStatus.IN_PROGRESS
        job.progress = 15
        await db.commit()

        video_id = extract_youtube_video_id(transcript_record.video_url)
        if not video_id:
            raise ValueError(f"Could not parse valid YouTube ID from URL: {transcript_record.video_url}")

        raw_snippets = await fetch_youtube_transcript_data(video_id)
        job.progress = 40
        await db.commit()

        # Combine snippets into logical semantic blocks (around 30-60 seconds or 80-150 words)
        combined_chunks = []
        current_text = []
        start_time = None
        last_time = 0.0

        for snippet in raw_snippets:
            if start_time is None:
                start_time = snippet["start"]
            current_text.append(snippet["text"])
            last_time = snippet["start"] + snippet.get("duration", 0.0)

            # Flush every ~75 words
            if len(" ".join(current_text).split()) >= 75:
                combined_chunks.append({
                    "content": " ".join(current_text),
                    "timestamp_start": round(start_time, 2),
                    "timestamp_end": round(last_time, 2),
                })
                current_text = []
                start_time = None

        if current_text:
            combined_chunks.append({
                "content": " ".join(current_text),
                "timestamp_start": round(start_time or 0.0, 2),
                "timestamp_end": round(last_time, 2),
            })

        transcript_record.raw_text = "\n".join([f"[{s['start']}s] {s['text']}" for s in raw_snippets])
        job.progress = 60
        await db.commit()

        # Save Chunks and Embeddings
        total = len(combined_chunks)
        for idx, item in enumerate(combined_chunks):
            embedding = await embedding_adapter.get_embedding(item["content"])
            chunk_obj = Chunk(
                document_id=document.id,
                content=item["content"],
                timestamp_start=item["timestamp_start"],
                timestamp_end=item["timestamp_end"],
                chunk_index=idx,
                embedding=embedding,
            )
            db.add(chunk_obj)
            job.progress = 60 + int((idx / total) * 35)

        document.status = DocumentStatus.INDEXED
        transcript_record.status = DocumentStatus.INDEXED
        job.status = JobStatus.COMPLETED
        job.progress = 100
        await db.commit()
        return total

    except Exception as e:
        # Roll the whole rebuild back before recording the failure so a partial
        # embed loop leaves no orphan chunk behind a FAILED banner and a failed
        # reprocess never empties previously-indexed content (ai-honesty 5).
        doc_id, tr_id, job_id = document.id, transcript_record.id, job.id
        await db.rollback()
        logger.error(f"YouTube processing error: {e}", exc_info=True)
        # The rollback expired the in-session rows; reload them so the FAILED write
        # is a clean UPDATE that fires no lazy load mid-commit in the async greenlet.
        document = (
            await db.execute(select(Document).where(Document.id == doc_id))
        ).scalar_one_or_none()
        transcript_record = (
            await db.execute(select(Transcript).where(Transcript.id == tr_id))
        ).scalar_one_or_none()
        job = (
            await db.execute(select(Job).where(Job.id == job_id))
        ).scalar_one_or_none()
        if document is not None:
            document.status = DocumentStatus.FAILED
            document.error_message = str(e)
        if transcript_record is not None:
            transcript_record.status = DocumentStatus.FAILED
        if job is not None:
            job.status = JobStatus.FAILED
            job.error = str(e)
        await db.commit()
        raise

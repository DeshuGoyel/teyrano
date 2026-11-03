from typing import List
import logging
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core import database as db_core
from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    require_editor,
    require_viewer,
    ensure_workspace_member,
    log_audit_event,
)
from app.models.models import (
    User,
    Document,
    Transcript,
    Membership,
    DocumentStatus,
    Job,
    JobStatus,
    RoleEnum,
)
from app.schemas.schemas import YouTubeCreate, YouTubeResponse
from app.services.youtube import process_youtube_ingestion
from app.services.llm_adapter import ProviderError

router = APIRouter(tags=["YouTube"])

logger = logging.getLogger(__name__)


def _with_document():
    """Transcript rows are serialized with their parent document, so the
    relationship must be eager-loaded (async sessions cannot lazy-load)."""
    return selectinload(Transcript.document)


async def _transcript_or_404(db: AsyncSession, transcript_id: str) -> Transcript:
    stmt = (
        select(Transcript)
        .options(_with_document())
        .where(Transcript.id == transcript_id)
    )
    transcript = (await db.execute(stmt)).scalar_one_or_none()
    if not transcript or not transcript.document:
        raise HTTPException(status_code=404, detail="YouTube transcript not found")
    return transcript


async def run_youtube_background(document_id: str, transcript_id: str, job_id: str):
    """Background task for YouTube transcript fetching and indexing."""
    async with db_core.AsyncSessionLocal() as session:
        doc_stmt = select(Document).where(Document.id == document_id)
        doc_res = await session.execute(doc_stmt)
        document = doc_res.scalar_one_or_none()

        tr_stmt = select(Transcript).where(Transcript.id == transcript_id)
        tr_res = await session.execute(tr_stmt)
        transcript = tr_res.scalar_one_or_none()

        job_stmt = select(Job).where(Job.id == job_id)
        job_res = await session.execute(job_stmt)
        job = job_res.scalar_one_or_none()

        if document and transcript and job:
            # process_youtube_ingestion records Document/Transcript/Job=FAILED with the
            # reason before re-raising. Swallowing the provider error here is not hiding
            # a failure - it is already on the rows the user and UI read - but letting it
            # escape a background task would only blow up the cycle after the 201 sent.
            try:
                await process_youtube_ingestion(session, document, transcript, job)
            except ProviderError as e:
                logger.warning(
                    "YouTube ingestion of transcript %s failed and is recorded on it: %s",
                    transcript_id,
                    e,
                )


@router.post("/workspaces/{id}/youtube", response_model=YouTubeResponse, status_code=status.HTTP_201_CREATED)
async def add_youtube_video(
    id: str,
    payload: YouTubeCreate,
    background_tasks: BackgroundTasks,
    membership: Membership = Depends(require_editor),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Add a YouTube video to workspace. Extracts transcript with timestamps, chunks, and indexes."""
    doc_title = payload.title or f"YouTube Video: {payload.video_url[:30]}"
    document = Document(
        workspace_id=id,
        title=doc_title,
        type="youtube",
        source_url=payload.video_url,
        status=DocumentStatus.PENDING,
    )
    db.add(document)
    await db.flush()

    transcript = Transcript(
        document_id=document.id,
        video_url=payload.video_url,
        language="en",
        status=DocumentStatus.PENDING,
    )
    db.add(transcript)
    await db.flush()

    job = Job(
        type="fetch_youtube",
        status=JobStatus.QUEUED,
        progress=0,
        metadata_info={"document_id": document.id, "transcript_id": transcript.id},
    )
    db.add(job)

    await log_audit_event(
        db, current_user.id, "youtube.add", "transcript", {"video_url": payload.video_url}
    )
    await db.commit()
    await db.refresh(transcript)

    background_tasks.add_task(run_youtube_background, document.id, transcript.id, job.id)

    return transcript


@router.get("/workspaces/{id}/youtube", response_model=List[YouTubeResponse])
async def list_workspace_youtube(
    id: str,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """List all YouTube videos and transcripts in workspace."""
    stmt = (
        select(Transcript)
        .join(Document, Transcript.document_id == Document.id)
        .options(_with_document())
        .where(Document.workspace_id == id)
        .order_by(Transcript.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/youtube/{id}", response_model=YouTubeResponse)
async def get_youtube(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get single YouTube transcript detail. Caller must belong to the owning
    workspace."""
    tr = await _transcript_or_404(db, id)
    await ensure_workspace_member(db, current_user, tr.document.workspace_id)
    return tr


@router.post("/youtube/{id}/reprocess", response_model=YouTubeResponse)
async def reprocess_youtube(
    id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Re-fetch transcript and refresh vector embeddings. Editor+ only."""
    tr = await _transcript_or_404(db, id)
    await ensure_workspace_member(
        db, current_user, tr.document.workspace_id, [RoleEnum.OWNER, RoleEnum.EDITOR]
    )
    doc = tr.document

    job = Job(
        type="reprocess_youtube",
        status=JobStatus.QUEUED,
        progress=0,
        metadata_info={"transcript_id": tr.id},
    )
    db.add(job)
    tr.status = DocumentStatus.PENDING
    doc.status = DocumentStatus.PENDING

    await log_audit_event(
        db, current_user.id, "youtube.reprocess", "transcript", {"transcript_id": id}
    )
    await db.commit()

    background_tasks.add_task(run_youtube_background, tr.document_id, tr.id, job.id)
    return tr

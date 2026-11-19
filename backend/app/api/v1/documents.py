import asyncio
import logging
import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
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
    Chunk,
    Membership,
    DocumentStatus,
    Job,
    JobStatus,
    RoleEnum,
)
from app.schemas.schemas import (
    DocumentResponse,
    ChunkResponse,
    DocumentStatusResponse,
    ReindexResponse,
)
from app.services.ingestion import validate_file, calculate_checksum, index_document_content
from app.services.llm_adapter import ProviderError
from app.services.storage import (
    store_document,
    read_document,
    delete_document as delete_stored_file,
)

router = APIRouter(tags=["Documents"])

logger = logging.getLogger(__name__)


async def _document_or_404(db: AsyncSession, document_id: str) -> Document:
    document = (await db.execute(
        select(Document).where(Document.id == document_id)
    )).scalar_one_or_none()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


async def run_indexing_background(document_id: str, content: bytes, job_id: str):
    """Background worker task for document indexing.

    index_document_content already writes Document=FAILED / Job=FAILED with the reason
    before it re-raises. Swallowing the exception here is not hiding a failure: it is
    recorded on the rows the user and the UI read. Letting it escape a background task
    would only blow up the response cycle after the 201 has been sent.
    """
    async with db_core.AsyncSessionLocal() as session:
        doc_stmt = select(Document).where(Document.id == document_id)
        doc_res = await session.execute(doc_stmt)
        document = doc_res.scalar_one_or_none()

        job_stmt = select(Job).where(Job.id == job_id)
        job_res = await session.execute(job_stmt)
        job = job_res.scalar_one_or_none()

        if document and job:
            try:
                await index_document_content(session, document, content, job)
            except ProviderError as e:
                logger.warning(
                    "Indexing of document %s failed and is recorded on the document: %s",
                    document_id,
                    e,
                )


@router.post("/workspaces/{id}/documents/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    membership: Membership = Depends(require_editor),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload PDF, DOCX, TXT, MD, HTML, CSV, PY or JSON to workspace. Queues asynchronous extraction and vector indexing."""
    file_type, content = await validate_file(file)
    checksum = calculate_checksum(content)

    # Check for duplicate in workspace
    dup_stmt = select(Document).where(
        Document.workspace_id == id,
        Document.checksum == checksum,
    )
    dup_res = await db.execute(dup_stmt)
    existing_doc = dup_res.scalar_one_or_none()
    if existing_doc:
        return existing_doc

    document = Document(
        workspace_id=id,
        title=file.filename or "Untitled Document",
        type=file_type,
        status=DocumentStatus.PENDING,
        checksum=checksum,
        file_size=len(content),
    )
    db.add(document)
    await db.flush()

    # Persist the raw upload so reindex / re-embed can read it back later.
    document.storage_path = await asyncio.to_thread(store_document, content, document.id, file_type)

    job = Job(
        type="ingest_document",
        status=JobStatus.QUEUED,
        progress=0,
        metadata_info={"document_id": document.id, "workspace_id": id},
    )
    db.add(job)
    await log_audit_event(
        db, current_user.id, "document.upload", "document", {"document_id": document.id, "title": document.title}
    )
    await db.commit()
    await db.refresh(document)

    # Dispatch to background task or queue
    background_tasks.add_task(run_indexing_background, document.id, content, job.id)

    return document


@router.get("/workspaces/{id}/documents", response_model=List[DocumentResponse])
async def list_workspace_documents(
    id: str,
    status_filter: Optional[DocumentStatus] = None,
    type_filter: Optional[str] = None,
    membership: Membership = Depends(require_viewer),
    db: AsyncSession = Depends(get_db),
):
    """List all documents indexed in the workspace with optional filters."""
    query = select(Document).where(Document.workspace_id == id)
    if status_filter:
        query = query.where(Document.status == status_filter)
    if type_filter:
        query = query.where(Document.type == type_filter)
    
    query = query.order_by(Document.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/documents/{id}", response_model=DocumentResponse)
async def get_document(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get single document metadata. Caller must belong to the owning workspace."""
    document = await _document_or_404(db, id)
    await ensure_workspace_member(db, current_user, document.workspace_id)
    return document


@router.delete("/documents/{id}")
async def delete_document(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete document and its associated chunks/embeddings. Editor+ only."""
    document = await _document_or_404(db, id)
    await ensure_workspace_member(
        db, current_user, document.workspace_id, [RoleEnum.OWNER, RoleEnum.EDITOR]
    )

    await log_audit_event(
        db, current_user.id, "document.delete", "document", {"document_id": id, "title": document.title}
    )
    await asyncio.to_thread(delete_stored_file, document.storage_path)
    await db.delete(document)
    await db.commit()
    return {"message": "Document and associated embeddings deleted successfully"}


@router.post("/documents/{id}/reindex", response_model=ReindexResponse)
async def reindex_document(
    id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Trigger incremental reindexing of document chunks. Editor+ only."""
    document = await _document_or_404(db, id)
    await ensure_workspace_member(
        db, current_user, document.workspace_id, [RoleEnum.OWNER, RoleEnum.EDITOR]
    )

    # Read the persisted original so re-extraction reflects the real content.
    content = await asyncio.to_thread(read_document, document.storage_path)
    if content is None:
        raise HTTPException(
            status_code=409,
            detail="Original file is missing from storage; re-upload before reindexing.",
        )

    job = Job(
        type="reindex_document",
        status=JobStatus.QUEUED,
        progress=0,
        metadata_info={"document_id": document.id},
    )
    db.add(job)
    document.status = DocumentStatus.PENDING
    await log_audit_event(
        db, current_user.id, "document.reindex", "document", {"document_id": id}
    )
    await db.commit()

    # Reindex using the stored original bytes.
    background_tasks.add_task(run_indexing_background, document.id, content, job.id)

    return ReindexResponse(document_id=document.id, job_id=job.id, status="queued")


@router.get("/documents/{id}/chunks", response_model=List[ChunkResponse])
async def get_document_chunks(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve indexed chunks and positions for a document.

    Chunks carry the full extracted text of the source file, so this is the
    most sensitive read in the vault — membership is verified before returning
    any content."""
    document = await _document_or_404(db, id)
    await ensure_workspace_member(db, current_user, document.workspace_id)
    stmt = select(Chunk).where(Chunk.document_id == id).order_by(Chunk.chunk_index)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/documents/{id}/status", response_model=DocumentStatusResponse)
async def get_document_status(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Check processing status and indexed chunk count."""
    document = await _document_or_404(db, id)
    await ensure_workspace_member(db, current_user, document.workspace_id)

    chunk_stmt = select(Chunk).where(Chunk.document_id == id)
    chunk_res = await db.execute(chunk_stmt)
    chunks = chunk_res.scalars().all()

    return DocumentStatusResponse(
        id=document.id,
        status=document.status,
        chunk_count=len(chunks),
        error_message=document.error_message,
    )

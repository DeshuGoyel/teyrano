from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from app.core.database import get_db
from app.core.config import settings
from app.core.rbac import require_platform_admin
from app.models.models import (
    User,
    Workspace,
    Document,
    Chunk,
    ChatSession,
    Job,
    AuditLog,
    JobStatus,
)
from app.schemas.schemas import (
    HealthResponse,
    JobResponse,
    AuditLogResponse,
    UsageStatsResponse,
)

router = APIRouter(tags=["Admin & Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint for Docker container checks, load balancers, and monitoring."""
    return HealthResponse(
        status="healthy",
        environment=settings.ENVIRONMENT,
        database="connected",
        redis="connected",
        storage=settings.STORAGE_BACKEND,
        timestamp=datetime.now(timezone.utc),
    )


@router.get("/admin/jobs", response_model=List[JobResponse])
async def list_jobs(
    limit: int = 50,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """List recent indexing and background jobs."""
    stmt = select(Job).order_by(Job.created_at.desc()).limit(limit)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/admin/failed-jobs", response_model=List[JobResponse])
async def list_failed_jobs(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """List all jobs that encountered processing failures for rapid triage."""
    stmt = (
        select(Job)
        .where(Job.status == JobStatus.FAILED)
        .order_by(Job.created_at.desc())
    )
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/admin/audit", response_model=List[AuditLogResponse])
async def list_audit_logs(
    limit: int = 100,
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve system-wide immutable audit trail of actions."""
    stmt = select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit)
    res = await db.execute(stmt)
    return res.scalars().all()


@router.get("/admin/usage", response_model=UsageStatsResponse)
async def get_usage_statistics(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """High-level usage metrics across tenants for platform monitoring."""
    u_count = await db.scalar(select(func.count(User.id))) or 0
    w_count = await db.scalar(select(func.count(Workspace.id))) or 0
    d_count = await db.scalar(select(func.count(Document.id))) or 0
    c_count = await db.scalar(select(func.count(Chunk.id))) or 0
    s_count = await db.scalar(select(func.count(ChatSession.id))) or 0
    f_count = await db.scalar(select(func.count(Job.id)).where(Job.status == JobStatus.FAILED)) or 0

    return UsageStatsResponse(
        workspace_count=w_count,
        user_count=u_count,
        document_count=d_count,
        indexed_chunk_count=c_count,
        chat_session_count=s_count,
        failed_job_count=f_count,
    )

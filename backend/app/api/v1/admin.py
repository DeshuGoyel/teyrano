import asyncio
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, text
from app.core.database import get_db
from app.core.config import settings
from app.core.redis import check_redis_health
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
async def health_check(request: Request, db: AsyncSession = Depends(get_db)):
    """Liveness/readiness probe that tells the truth.

    The database is actually pinged (SELECT 1). Redis reports ``not_configured``
    because this deployment does not (yet) wire a Redis client — reporting it
    "connected" would be a false readiness signal. Sentry reports the state this
    boot actually computed, never an assumption. A failed DB ping returns 503
    so a load balancer pulls the instance out rather than routing traffic to it."""
    db_state = "connected"
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_state = "unavailable"

    # The lifespan stores what _init_sentry() really did; the DSN fallback keeps
    # the field honest in tests that build the app without running lifespan.
    sentry_state = getattr(request.app.state, "sentry_state", None)
    if sentry_state is None:
        sentry_state = "on" if settings.SENTRY_DSN else "off"

    from app.services.storage import storage_health
    storage_ok, storage_state = await asyncio.to_thread(storage_health)
    healthy = db_state == "connected" and storage_ok
    redis_state = await check_redis_health()
    payload = HealthResponse(
        status="healthy" if healthy else "degraded",
        environment=settings.ENVIRONMENT,
        database=db_state,
        redis=redis_state,
        storage=storage_state,
        sentry=sentry_state,
        timestamp=datetime.now(timezone.utc),
    )
    if not healthy:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(mode="json"),
        )
    return payload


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


@router.get("/admin/audit/verify")
async def verify_audit_trail(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Check the audit hash chain and name the first broken row, if any."""
    from app.core.audit import verify_audit_chain

    return await verify_audit_chain(db)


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

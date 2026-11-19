"""S21 — privacy self-service: take my data with me, and delete my account.

Every route here is scoped to the authenticated principal and re-checks
ownership per object; nothing accepts a user id from a caller. Erasure adds one
extra control on top of the session, because it is the one action in this app
that cannot be undone: it requires the account password again, and it only runs
after ``ACCOUNT_DELETION_GRACE_DAYS`` have elapsed — the window is what stops a
leftover signed-in tab, or a hijacked session, from wiping someone.

Authorization is deliberately two-headed on the execute route: the account
holder *or* a platform operator (support ticket, deceased account, court
request), never an arbitrary workspace role.
"""

import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.config import settings
from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event, require_platform_admin
from app.core.security import verify_password
from app.models.models import User
from app.models.privacy import (
    DeletionRequest,
    DeletionRequestStatus,
    ExportJob,
    ExportJobStatus,
)
from app.schemas.schemas import (
    DeletionRequestCreate,
    DeletionRequestResponse,
    DeletionStatusResponse,
    ErasureResultResponse,
    ExportJobResponse,
)
from app.services import storage
from app.services.privacy import aware_dt, build_export_payload, erase_account

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/privacy", tags=["Privacy"])

# What deletion does NOT remove, stated to the member in the response rather
# than hidden in a policy page. Each entry is a category the platform is either
# legally required to keep or cannot delete without destroying another person's
# record — see app/services/privacy.py for the reasoning.
RETAINED_AFTER_DELETION = [
    "Listing issue report metadata; your report text and review notes are removed",
    "Deal rooms and deal messages you exchanged with a counterparty",
    "Escrow, payment and milestone references recorded in Teyrano workspaces (not proof of partner-held funds)",
    "Wallet top-up and promotion-credit ledger entries tied to payments",
    "Verification evidence recorded against a property another party buys or sells",
    "The append-only audit chain (its hash covers the actor id, so rows cannot be rewritten or removed)",
    "Property records you listed, with your description removed and the listing withdrawn from public search",
]


def _client_ip(request: Request) -> Optional[str]:
    return request.client.host if request.client else None


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def _own_export(db: AsyncSession, user: User, job_id: str) -> ExportJob:
    """Fetch an export by id, scoped to its owner. Another member's id reads as
    absent, so the route cannot be used to test which accounts exist."""
    job = (await db.execute(
        select(ExportJob).where(ExportJob.id == job_id, ExportJob.user_id == user.id)
    )).scalar_one_or_none()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Export not found")
    return job


@router.post("/exports", response_model=ExportJobResponse, status_code=status.HTTP_201_CREATED)
async def create_export(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Build a JSON snapshot of everything held for this account.

    Assembled inside the request, so the job is created already completed —
    there is no export worker in this build and no fake "queued" state. The file
    is written to the storage backend and downloadable until it expires.
    """
    payload, counts = await build_export_payload(db, current_user)
    blob = json.dumps(payload, ensure_ascii=False, indent=2, default=str).encode("utf-8")

    job = ExportJob(
        user_id=current_user.id,
        status=ExportJobStatus.COMPLETED,
        filename=f"teyrano-account-export-{current_user.id[:8]}-{_now():%Y%m%d}.json",
        size_bytes=len(blob),
        sections=counts,
        created_at=_now(),
        expires_at=_now() + timedelta(days=settings.EXPORT_RETENTION_DAYS),
    )
    db.add(job)
    await db.flush()  # the row id names the stored file

    try:
        job.storage_path = await asyncio.to_thread(storage.store_document, blob, job.id, "json")
    except OSError as exc:
        # No file, so no receipt: roll the row back rather than advertise an
        # export that cannot be downloaded.
        logger.error("Export write failed for user %s: %s", current_user.id[:8], exc)
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The export could not be written to storage. Nothing was saved; please try again.",
        ) from exc

    await log_audit_event(
        db, current_user.id, "privacy.export_created", "export_job",
        {"job_id": job.id, "total_rows": sum(counts.values())}, ip=_client_ip(request),
    )
    await db.commit()
    await db.refresh(job)
    return job


@router.get("/exports", response_model=list[ExportJobResponse])
async def list_exports(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """This account's export receipts, newest first."""
    rows = (await db.execute(
        select(ExportJob).where(ExportJob.user_id == current_user.id).order_by(ExportJob.created_at.desc())
    )).scalars().all()
    return list(rows)


@router.get("/exports/{job_id}", response_model=ExportJobResponse)
async def get_export(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Metadata for one export receipt (contents stay in the file)."""
    return await _own_export(db, current_user, job_id)


@router.get("/exports/{job_id}/download")
async def download_export(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Serve the export file while it is inside the retention window.

    Past ``expires_at`` the row stays (it is the record that the right was
    served) but the file is removed on the first attempt to read it, so the PII
    copy has a real end date instead of an aspiration.
    """
    job = await _own_export(db, current_user, job_id)
    expires = aware_dt(job.expires_at)
    if expires is not None and expires <= _now():
        if job.storage_path:
            await asyncio.to_thread(storage.delete_document, job.storage_path)
        job.storage_path = None
        job.error = f"Removed after the {settings.EXPORT_RETENTION_DAYS}-day retention window."
        await log_audit_event(
            db, current_user.id, "privacy.export_expired", "export_job", {"job_id": job.id},
        )
        await db.commit()
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail=(
                f"This export passed its {settings.EXPORT_RETENTION_DAYS}-day retention window "
                "and the file no longer exists. Create a new export."
            ),
        )

    blob = await asyncio.to_thread(storage.read_document, job.storage_path) if job.storage_path else None
    if blob is None:
        # Honest distinction: the row says completed but there is nothing to
        # serve. That is a storage fault, not an empty export.
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The export file is not available from storage. Create a new export.",
        )
    return Response(
        content=blob,
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{job.filename}"'},
    )


@router.delete("/exports/{job_id}")
async def delete_export(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Withdraw an export copy before it expires."""
    job = await _own_export(db, current_user, job_id)
    removed = await asyncio.to_thread(storage.delete_document, job.storage_path)
    await log_audit_event(
        db, current_user.id, "privacy.export_deleted", "export_job",
        {"job_id": job.id, "file_removed": removed},
    )
    await db.delete(job)
    await db.commit()
    return {"message": "Export removed", "file_removed": removed}


# ---------------------------------------------------------------------------
# Deletion (grace period, then erasure)
# ---------------------------------------------------------------------------

@router.get("/deletion", response_model=DeletionStatusResponse)
async def deletion_status(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """The window, any pending request, and what deletion will not remove."""
    pending = (await db.execute(
        select(DeletionRequest)
        .where(
            DeletionRequest.user_id == current_user.id,
            DeletionRequest.status == DeletionRequestStatus.PENDING,
        )
        .order_by(DeletionRequest.requested_at.desc())
        .limit(1)
    )).scalar_one_or_none()

    return DeletionStatusResponse(
        grace_days=settings.ACCOUNT_DELETION_GRACE_DAYS,
        export_retention_days=settings.EXPORT_RETENTION_DAYS,
        erased=current_user.erased_at is not None,
        pending=pending,
        retained_after_deletion=RETAINED_AFTER_DELETION,
    )


@router.post("/deletion", response_model=DeletionRequestResponse, status_code=status.HTTP_201_CREATED)
async def request_deletion(
    payload: DeletionRequestCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Schedule account erasure for the end of the grace period.

    Re-authenticates with the password, and refuses to stack a second request on
    a pending one: the clock must not be restartable (or extendable) by whoever
    reaches the endpoint first.
    """
    if not verify_password(payload.password, current_user.password_hash):
        # The wrong password here is a failed sensitive action, not a profile
        # read, so it is audited — with no hint of what was typed.
        await log_audit_event(
            db, current_user.id, "privacy.deletion_request_denied", "user", ip=_client_ip(request),
        )
        await db.commit()
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Password is incorrect")

    existing = (await db.execute(
        select(DeletionRequest).where(
            DeletionRequest.user_id == current_user.id,
            DeletionRequest.status == DeletionRequestStatus.PENDING,
        ).limit(1)
    )).scalar_one_or_none()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "A deletion request is already pending for this account. Cancel it, "
                "or wait for the grace period and execute it."
            ),
        )

    record = DeletionRequest(
        user_id=current_user.id,
        status=DeletionRequestStatus.PENDING,
        requested_at=_now(),
        eligible_at=_now() + timedelta(days=settings.ACCOUNT_DELETION_GRACE_DAYS),
        reason=payload.reason,
        ip=_client_ip(request),
    )
    db.add(record)
    await db.flush()
    await log_audit_event(
        db, current_user.id, "privacy.deletion_requested", "deletion_request",
        {"request_id": record.id, "grace_days": settings.ACCOUNT_DELETION_GRACE_DAYS},
        ip=_client_ip(request),
    )
    await db.commit()
    await db.refresh(record)
    return record


async def _own_request(db: AsyncSession, user: User, request_id: str) -> DeletionRequest:
    record = (await db.execute(
        select(DeletionRequest).where(DeletionRequest.id == request_id, DeletionRequest.user_id == user.id)
    )).scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deletion request not found")
    return record


@router.post("/deletion/{request_id}/cancel", response_model=DeletionRequestResponse)
async def cancel_deletion(
    request_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Withdraw a pending deletion request. Only pending ones can be withdrawn —
    a completed erasure is not a state you can talk your way back into."""
    record = await _own_request(db, current_user, request_id)
    if record.status != DeletionRequestStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This request is already {record.status.value} and cannot be cancelled",
        )
    record.status = DeletionRequestStatus.CANCELLED
    record.cancelled_at = _now()
    await log_audit_event(
        db, current_user.id, "privacy.deletion_cancelled", "deletion_request",
        {"request_id": record.id}, ip=_client_ip(request),
    )
    await db.commit()
    await db.refresh(record)
    return record


@router.post("/deletion/{request_id}/execute", response_model=ErasureResultResponse)
async def execute_deletion(
    request_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Erase the account now that the grace period has run.

    The account holder may run it, and so may a platform operator (support
    ticket, legal request) — nobody else. Before the grace period ends it is a
    409, which is the point of the window.
    """
    record = (await db.execute(select(DeletionRequest).where(DeletionRequest.id == request_id))).scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deletion request not found")
    # An operator is someone acting on *another* account. Being an admin and erasing
    # your own does not make it an operator action — recording it that way would put
    # a support intervention in the audit trail that never happened.
    on_behalf_of = record.user_id != current_user.id
    if on_behalf_of and not current_user.is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the account holder or a platform operator can execute a deletion request",
        )
    if record.status != DeletionRequestStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"This request is already {record.status.value}",
        )

    subject = await db.get(User, record.user_id)
    if subject is None:
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="That account no longer exists")
    if subject.erased_at is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="That account has already been erased")

    eligible = aware_dt(record.eligible_at)
    now = _now()
    if eligible is not None and eligible > now:
        hours_left = max(1, int((eligible - now).total_seconds() // 3600) + 1)
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"The {settings.ACCOUNT_DELETION_GRACE_DAYS}-day grace period has not ended. "
                f"Erasure is available in about {hours_left} hours, or you can cancel."
            ),
        )

    target_id = subject.id
    scope = await erase_account(db, subject)
    record.status = DeletionRequestStatus.COMPLETED
    record.completed_at = now
    record.scope = scope
    # Only an intervention on someone else's account names an executor; a
    # self-execution has no second party to attribute.
    record.executed_by = current_user.id if on_behalf_of else None

    # The audit row records *who acted*, so the actor is always the caller: for a
    # self-execution that is the account holder, and for an operator it is the
    # operator — writing the victim's id there would make the tamper-evident trail
    # claim they deleted themselves. Metadata is counts only: no names, contacts or
    # document contents, and no copy of the reason the requester typed.
    await log_audit_event(
        db, current_user.id, "privacy.account_erased", "user",
        {"request_id": record.id, "subject_user_id": target_id, "by_operator": on_behalf_of,
         **{k: v for k, v in scope.items() if isinstance(v, (int, bool))}},
        ip=_client_ip(request),
    )
    await db.commit()

    return ErasureResultResponse(
        request_id=record.id,
        status=record.status,
        erased_at=now,
        scope=scope,
        message=(
            "The account was erased and every session was revoked. Signed-in tabs "
            "will be refused on their next request."
        ),
    )


@router.get("/deletion-requests", response_model=list[DeletionRequestResponse])
async def list_deletion_requests(
    current_user: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Operator queue: pending erasure requests across all tenants.

    Cross-tenant, so it is admin-only. Returns the grace-period clock and the
    status — no names, contacts or reasons.
    """
    rows = (await db.execute(
        select(DeletionRequest)
        .where(DeletionRequest.status == DeletionRequestStatus.PENDING)
        .order_by(DeletionRequest.eligible_at.asc())
    )).scalars().all()
    return list(rows)

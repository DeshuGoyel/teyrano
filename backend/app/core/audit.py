"""Append-only, tamper-evident audit trail.

`audit_logs` rows are linked by a SHA-256 hash chain: each row stores the hash of
the previous row and its own hash over its canonical contents. Editing or deleting
a row breaks the chain, and `verify_audit_chain` names the first broken row — so
"immutable audit trail" is a property that can be checked, not a claim.

Rows written before this existed have ``hash IS NULL``. They are reported as
``unchained`` and are never retroactively hashed (doing so would claim they were
recorded under the chain when they were not).
"""
import hashlib
import json
import logging
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import Session

from app.models.models import AuditLog

logger = logging.getLogger(__name__)

GENESIS = "GENESIS"


class AuditChainViolation(RuntimeError):
    """Raised when something tries to UPDATE or DELETE an audit row."""


def _normalise(dt: Optional[datetime]) -> str:
    if dt is None:
        return ""
    # SQLite hands back naive datetimes; treat them as UTC so the hash is stable
    # across dialects (Postgres returns tz-aware values).
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).isoformat()


def canonical_payload(row: AuditLog) -> str:
    """Deterministic text for one row. Any change to a stored field changes this."""
    return "|".join(
        [
            row.id or "",
            row.user_id or "",
            row.action or "",
            row.entity or "",
            json.dumps(row.metadata_info or {}, sort_keys=True, separators=(",", ":"), default=str),
            row.ip or "",
            _normalise(row.created_at),
        ]
    )


def compute_hash(prev_hash: str, payload: str) -> str:
    return hashlib.sha256(f"{prev_hash}\n{payload}".encode("utf-8")).hexdigest()


async def append_audit(
    db: AsyncSession,
    *,
    user_id: Optional[str],
    action: str,
    entity: str,
    metadata_info: Optional[dict] = None,
    ip: Optional[str] = None,
) -> AuditLog:
    """Chain and add one audit row (no commit; the caller commits)."""
    last = (
        await db.execute(
            select(AuditLog)
            .where(AuditLog.hash.isnot(None))
            .order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    prev_hash = last.hash if last is not None else GENESIS

    row = AuditLog(
        user_id=user_id,
        action=action,
        entity=entity,
        metadata_info=metadata_info or {},
        ip=ip,
        created_at=datetime.now(timezone.utc),
        prev_hash=prev_hash,
    )
    if row.id is None:
        # The column default fires at flush; we need the id for the payload now.
        from app.models.models import generate_uuid

        row.id = generate_uuid()
    row.hash = compute_hash(prev_hash, canonical_payload(row))
    db.add(row)
    return row


async def verify_audit_chain(db: AsyncSession) -> dict:
    """Walk the chain in order and return the first broken row, if any.

    Returns ``{ok, checked, unchained, broken_id, reason}``.
    """
    rows = (
        await db.execute(select(AuditLog).order_by(AuditLog.created_at.asc(), AuditLog.id.asc()))
    ).scalars().all()

    prev_hash = GENESIS
    checked = 0
    unchained = 0
    for row in rows:
        if row.hash is None:
            unchained += 1
            continue
        if row.prev_hash != prev_hash:
            return {
                "ok": False,
                "checked": checked,
                "unchained": unchained,
                "broken_id": row.id,
                "reason": "previous-hash mismatch (a row was removed or reordered)",
            }
        expected = compute_hash(row.prev_hash, canonical_payload(row))
        if expected != row.hash:
            return {
                "ok": False,
                "checked": checked,
                "unchained": unchained,
                "broken_id": row.id,
                "reason": "row contents changed after it was written",
            }
        prev_hash = row.hash
        checked += 1

    return {
        "ok": True,
        "checked": checked,
        "unchained": unchained,
        "broken_id": None,
        "reason": None,
    }


# ---------------------------------------------------------------------------
# Append-only enforcement at the ORM boundary.
#
# Postgres additionally revokes UPDATE/DELETE on the table; this listener is the
# portable half, so SQLite (dev/tests) behaves the same way as production.
# ---------------------------------------------------------------------------
@event.listens_for(Session, "before_flush")
def _audit_rows_are_append_only(session, flush_context, instances):
    for obj in session.deleted:
        if isinstance(obj, AuditLog):
            raise AuditChainViolation("audit_logs is append-only: DELETE is refused")
    for obj in session.dirty:
        if isinstance(obj, AuditLog) and session.is_modified(obj, include_collections=False):
            raise AuditChainViolation("audit_logs is append-only: UPDATE is refused")

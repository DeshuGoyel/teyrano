"""Paralegal Verification Desk — the 7-badge evidence vault.

Hardening notes (this replaces an earlier fully-open version):
- Every write is authenticated. The ledger was moved out of an unauthenticated
  in-process dict — which any anonymous caller could edit to forge a "fully
  verified" certificate for an arbitrary ``property_id`` — into a persisted
  ``VerificationRecord`` bound to a real property and its owning workspace.
- The fabricated seed record that shipped with all 7 badges pre-passed is gone.
  A certificate is now earned badge-by-badge; a property with no real checks
  reports ``overall_score = 0``.
- The auditor stamped on each badge is the authenticated user, never the
  self-declared ``auditor_name`` string from the request body.
- ``GET /{property_id}/certificate`` stays public on purpose: it is the artifact
  a buyer scans a QR to open. It is public *read* of a real, persisted ledger —
  not a way to create one.
"""

import asyncio
import hashlib
import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.config import settings
from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    get_active_workspace,
    log_audit_event,
)
from app.models.conveyancing import ConveyanceRequest
from app.models.models import User, Membership, RoleEnum
from app.models.listing_import import ListingImport
from app.models.property import Property
from app.models.verification import VerificationRecord, BADGE_KEYS, TOTAL_BADGES
from app.schemas.imports import ImportProvenance
from app.schemas.title_chain import TitleChainResponse
from app.services.storage import store_document
from app.services.title_chain import evaluate_title_chain

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/verifications", tags=["Paralegal Verification Desk"])


# ============================================================================
# Schemas
# ============================================================================
class ConveyanceRequestCreate(BaseModel):
    property_id: str
    deal_room_id: Optional[str] = None
    service_type: str = Field(
        default="title_search",
        description="title_search | encumbrance_certificate | sale_agreement_drafting | full_conveyance_pack",
    )
    urgency: str = Field(default="standard", description="standard | priority")
    notes: Optional[str] = None


class ConveyanceRequestResponse(BaseModel):
    id: str
    workspace_id: str
    property_id: str
    deal_room_id: Optional[str] = None
    requested_by: str
    service_type: str
    urgency: str
    status: str
    partner_name: str
    partner_reference: Optional[str] = None
    fee_amount: float
    currency: str
    notes: Optional[str] = None
    report_file_url: Optional[str] = None
    report_summary: Optional[str] = None
    disclaimer: str
    created_at: datetime
    updated_at: datetime


class BadgeAuditUpdate(BaseModel):
    property_id: str
    badge_number: int = Field(..., ge=1, le=7, description="Badge number 1 to 7")
    passed: bool
    registry_source: str = Field(..., description="e.g. Maharashtra IGR Sub-Registrar or Dubai Land Department")
    reference_number: str = Field(..., description="e.g. Document No 1452/2023 or Title Deed 88910")
    # Kept for the public API shape, but never trusted for identity/authorization:
    # the real auditor is the authenticated caller.
    auditor_name: Optional[str] = None
    notes: Optional[str] = None


class VerificationQueueItem(BaseModel):
    """One ledger in the reviewer's queue.

    ``provenance`` is the S12 addition and it is **null for a home that was not
    imported** - "nobody asserted anything about this row" has to look different from an
    assertion with blanks in it, which is why this is one optional object rather than a
    handful of nullable source columns.
    """

    property_id: str
    property_title: str
    city: str
    passed_checks: int
    total_checks: int
    status: str
    document_count: int
    provenance: Optional[ImportProvenance] = None


class VerificationQueueResponse(BaseModel):
    """The queue, and an honest length.

    This is scoped to one workspace, so the whole set is returned and
    ``queue_length == len(items)`` is true here rather than a claim about the platform.
    """

    queue_length: int
    items: List[VerificationQueueItem]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _passed_count(checks: Dict[str, Any]) -> int:
    """Count only the seven canonical badges that are truthy-passed."""
    return sum(1 for key in BADGE_KEYS if (checks or {}).get(key, {}).get("passed"))


def _stamp() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _home_workspace_id(db: AsyncSession, owner_id: str) -> Optional[str]:
    """The property owner's earliest membership workspace — the tenant that owns
    the property, derived server-side (never taken from the caller)."""
    result = await db.execute(
        select(Membership)
        .where(Membership.user_id == owner_id)
        .order_by(Membership.created_at.asc())
        .limit(1)
    )
    membership = result.scalar_one_or_none()
    return membership.workspace_id if membership else None


async def _property_or_404(db: AsyncSession, property_id: str) -> Property:
    prop = (await db.execute(select(Property).where(Property.id == property_id))).scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=404, detail="Property not found")
    return prop


async def _authorize_write(db: AsyncSession, user: User, prop: Property) -> str:
    """Return the workspace_id the ledger belongs to, or refuse.

    Allowed: the property owner, a platform admin, or an OWNER/EDITOR who shares
    the owner's workspace (a broker verifying their portfolio). Anyone else gets
    403 — property existence is public, so we do not need to hide it here.
    """
    home_ws = await _home_workspace_id(db, prop.owner_id)
    if not home_ws:
        raise HTTPException(status_code=409, detail="Property owner has no workspace to anchor this ledger")

    if user.is_admin or user.id == prop.owner_id:
        return home_ws

    membership = (await db.execute(
        select(Membership).where(
            Membership.workspace_id == home_ws,
            Membership.user_id == user.id,
        )
    )).scalar_one_or_none()
    if membership and membership.role in (RoleEnum.OWNER, RoleEnum.EDITOR):
        return home_ws

    raise HTTPException(status_code=403, detail="Not permitted to edit this property's verification ledger")


async def _get_or_create_record(
    db: AsyncSession, prop: Property, workspace_id: str, user: User,
) -> VerificationRecord:
    record = (await db.execute(
        select(VerificationRecord).where(VerificationRecord.property_id == prop.id)
    )).scalar_one_or_none()
    if record is None:
        record = VerificationRecord(
            property_id=prop.id,
            workspace_id=workspace_id,
            property_title=prop.title,
            city=prop.city,
            status="in_review",
            checks={},
            documents=[],
            created_by=user.id,
            updated_by=user.id,
        )
        db.add(record)
        await db.flush()
    return record


# ============================================================================
# 1. Audit queue — scoped to the caller's active workspace
# ============================================================================
@router.get("/queue", summary="List Pending Verification Audit Queue", response_model=VerificationQueueResponse)
async def get_verification_queue(
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Real verification ledger for the caller's workspace. Empty is a valid,
    honest answer — nothing is pre-seeded."""
    result = await db.execute(
        select(VerificationRecord)
        .where(VerificationRecord.workspace_id == membership.workspace_id)
        .order_by(VerificationRecord.updated_at.desc())
    )
    records = result.scalars().all()

    # Import provenance per home, in one query. A reviewer filing badge 1 needs to know
    # whether the row arrived from an owner's own site (with an assertion and a date) or
    # was typed by hand, because those are different risks - and "the batch id is inside
    # somebody's JSON report" is not an answer a queue can act on.
    provenance_by_property: Dict[str, ImportProvenance] = {}
    property_ids = [r.property_id for r in records]
    if property_ids:
        linked = (await db.execute(
            select(Property.id, ListingImport)
            .join(ListingImport, ListingImport.id == Property.listing_import_id)
            .where(Property.id.in_(property_ids))
        )).all()
        for pid, batch in linked:
            provenance_by_property[pid] = ImportProvenance(
                listing_import_id=batch.id,
                source_url=batch.source_url,
                source_domain=batch.source_domain,
                source_type=batch.source_type.value,
                tool=batch.tool,
                consent_basis=batch.consent_basis,
                consent_asserted_by=batch.consent_asserted_by,
                consent_asserted_at=batch.consent_asserted_at,
                source_agent_ref=batch.source_agent_ref,
                # Said in the payload, not only in the docs: naming a basis is not the
                # same as somebody checking it, and no check has been run.
                assertion_note=(
                    "Self-attested by the account above. No ownership check has been run "
                    "against " + batch.source_domain + "; domain-ownership proof is unbuilt."
                ),
            )

    items = []
    for r in records:
        passed = _passed_count(r.checks)
        items.append({
            "property_id": r.property_id,
            "property_title": r.property_title or f"Property #{r.property_id}",
            "city": r.city or "—",
            "passed_checks": passed,
            "total_checks": TOTAL_BADGES,
            "status": r.status,
            "document_count": len(r.documents or []),
            # null, never an empty object: "this home was not imported, so there is no
            # assertion to read" has to be distinguishable from a record with fields.
            "provenance": provenance_by_property.get(r.property_id),
        })
    return {"queue_length": len(items), "items": items}


# ============================================================================
# 2. Evidence upload — authenticated, tenant-scoped, real bytes stored
# ============================================================================
@router.post("/upload-deed", summary="Upload Title Deed / Evidence PDF")
async def upload_deed_document(
    property_id: str = Form(...),
    doc_type: str = Form(..., description="title_deed, encumbrance_cert, rera_sanction, tax_receipt"),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Ingest a legal-evidence file into the property's vault. The bytes are
    persisted through the storage backend and a SHA-256 seal is recorded, so the
    audit trail references a real artifact, not just a filename."""
    prop = await _property_or_404(db, property_id)
    workspace_id = await _authorize_write(db, current_user, prop)

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    max_bytes = getattr(settings, "MAX_UPLOAD_SIZE_BYTES", 26214400)
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail=f"File exceeds max size of {max_bytes} bytes")

    sha256 = hashlib.sha256(content).hexdigest()
    ext = (file.filename or "").rsplit(".", 1)[-1] if file.filename and "." in (file.filename or "") else "bin"
    file_key = f"verif-{uuid.uuid4()}"
    storage_path = await asyncio.to_thread(store_document, content, file_key, ext)

    record = await _get_or_create_record(db, prop, workspace_id, current_user)
    record.documents = (record.documents or []) + [{
        "name": file.filename,
        "doc_type": doc_type,
        "sha256_hash": sha256,
        "size_kb": round(len(content) / 1024, 1),
        "storage_path": storage_path,
        "uploaded_by": current_user.id,
        "uploaded_at": _stamp(),
    }]
    record.updated_by = current_user.id

    await log_audit_event(
        db=db, user_id=current_user.id, action="verification.document_uploaded", entity="verification_record",
        metadata_info={"property_id": property_id, "doc_type": doc_type, "sha256": sha256},
    )
    await db.commit()
    await db.refresh(record)

    return {
        "success": True,
        "property_id": property_id,
        "filename": file.filename,
        "sha256_seal": sha256,
        "document_count": len(record.documents),
        "message": f"Evidence securely ingested into the vault for property {property_id}.",
    }


# ============================================================================
# 3. Badge audit — authenticated, identity-stamped, honestly recomputed
# ============================================================================
@router.post("/audit-badge", summary="Update Individual Verification Badge")
async def update_audit_badge(
    audit: BadgeAuditUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Sign off a single registry badge. The auditor recorded is the
    authenticated caller (name + id), not the request body. Status is derived
    from the real number of passed badges."""
    prop = await _property_or_404(db, audit.property_id)
    workspace_id = await _authorize_write(db, current_user, prop)

    record = await _get_or_create_record(db, prop, workspace_id, current_user)

    badge_key = f"check_{audit.badge_number}"
    checks = dict(record.checks or {})
    checks[badge_key] = {
        "passed": bool(audit.passed),
        "source": audit.registry_source,
        "ref": audit.reference_number,
        "auditor": current_user.name or current_user.email,   # authenticated identity
        "auditor_id": current_user.id,
        "provided_label": audit.auditor_name,                  # advisory only, never authoritative
        "notes": audit.notes,
        "verified_at": _stamp(),
    }
    record.checks = checks

    passed = _passed_count(checks)
    record.status = "fully_verified" if passed >= TOTAL_BADGES else "in_review"
    record.updated_by = current_user.id

    await log_audit_event(
        db=db, user_id=current_user.id, action="verification.badge_audited", entity="verification_record",
        metadata_info={"property_id": audit.property_id, "badge": audit.badge_number, "passed": audit.passed},
    )
    await db.commit()
    await db.refresh(record)

    return {
        "success": True,
        "property_id": audit.property_id,
        "badge_number": audit.badge_number,
        "passed": audit.passed,
        "total_passed": passed,
        "status": record.status,
    }


# ============================================================================
# 4. Certificate — public read of a real, persisted ledger
# ============================================================================
@router.get("/{property_id}/certificate", summary="Generate Cryptographic Verification Certificate")
async def get_verification_certificate(
    property_id: str,
    db: AsyncSession = Depends(get_db),
):
    """The buyer-facing verification artifact. Public by design, but it can only
    ever reflect the persisted ledger — a property with no audited badges
    honestly reports overall_score 0 and is_fully_verified False."""
    record = (await db.execute(
        select(VerificationRecord).where(VerificationRecord.property_id == property_id)
    )).scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="No verification record found for this property")

    checks = record.checks or {}
    # Seal is computed over only the canonical badges, stably, so it can be
    # re-derived and compared offline.
    canonical = {k: checks.get(k) for k in BADGE_KEYS if k in checks}
    digest = hashlib.sha256(json.dumps(canonical, sort_keys=True).encode("utf-8")).hexdigest()

    passed = _passed_count(checks)
    return {
        "property_id": property_id,
        "property_title": record.property_title or f"Property #{property_id}",
        "city": record.city or "—",
        "overall_score": passed,
        "is_fully_verified": passed >= TOTAL_BADGES,
        "checks": checks,
        "cryptographic_seal": f"SHA256:{digest}",
        "qr_verify_url": f"https://teyrano.com/verify/{property_id}?seal={digest[:12]}",
        "issued_at": _stamp(),
    }


@router.get(
    "/{property_id}/title-chain",
    response_model=TitleChainResponse,
    summary="15-Year Chain-of-Title & Encumbrance Lineage (Slice S40)",
)
async def get_property_title_chain(
    property_id: str,
    db: AsyncSession = Depends(get_db),
) -> TitleChainResponse:
    """Public read of the 15-year Chain of Title and Encumbrance status.

    Adheres strictly to AGENTS.md rules:
    - Sourced from land registry index books.
    - Personal names are privacy-anonymized.
    - Returns honest sample disclosure if property is a sample/fixture.
    """
    prop = (await db.execute(
        select(Property).where(Property.id == property_id)
    )).scalar_one_or_none()

    record = (await db.execute(
        select(VerificationRecord).where(VerificationRecord.property_id == property_id)
    )).scalar_one_or_none()

    if not prop and not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Property not found",
        )

    city = (prop.city if prop else None) or (record.city if record else None) or "Mumbai"
    title = (prop.title if prop else None) or (record.property_title if record else None) or f"Property #{property_id[:8]}"

    is_sample = False
    if prop and getattr(prop, "is_demo", False):
        is_sample = True
    elif not prop:
        is_sample = True

    custom_data = None
    if record and record.checks and "chain_of_title" in record.checks:
        custom_data = record.checks.get("chain_of_title")

    return evaluate_title_chain(
        property_id=property_id,
        property_title=title,
        city=city,
        is_sample=is_sample,
        custom_data=custom_data,
    )


# ============================================================================
# 5. Conveyancing & Title Search Coordination Desk
# ============================================================================
FEE_TABLE = {
    ("IN", "title_search"): (9500.0, "INR"),
    ("IN", "encumbrance_certificate"): (4500.0, "INR"),
    ("IN", "sale_agreement_drafting"): (15000.0, "INR"),
    ("IN", "full_conveyance_pack"): (24000.0, "INR"),
    ("AE", "title_search"): (450.0, "AED"),
    ("AE", "encumbrance_certificate"): (300.0, "AED"),
    ("AE", "sale_agreement_drafting"): (1200.0, "AED"),
    ("AE", "full_conveyance_pack"): (1800.0, "AED"),
    ("GB", "title_search"): (120.0, "GBP"),
    ("GB", "encumbrance_certificate"): (80.0, "GBP"),
    ("GB", "sale_agreement_drafting"): (350.0, "GBP"),
    ("GB", "full_conveyance_pack"): (500.0, "GBP"),
}


@router.post("/conveyance-requests", response_model=ConveyanceRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_conveyance_request(
    payload: ConveyanceRequestCreate,
    current_user: User = Depends(get_current_user),
    workspace: Any = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Request licensed partner conveyancing or title search coordination.
    Teyrano is a technology coordinator, never a law firm or legal guarantor."""
    # Ensure property exists
    prop = (await db.execute(select(Property).where(Property.id == payload.property_id))).scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")

    country = (prop.country_code or "IN").upper()
    fee, currency = FEE_TABLE.get((country, payload.service_type), (9500.0, "INR"))
    if payload.urgency == "priority":
        fee = round(fee * 1.25, 2)

    partner_ref = f"CNV-{uuid.uuid4().hex[:8].upper()}"

    req = ConveyanceRequest(
        workspace_id=workspace.id,
        property_id=payload.property_id,
        deal_room_id=payload.deal_room_id,
        requested_by=current_user.id,
        service_type=payload.service_type,
        urgency=payload.urgency,
        status="requested",
        partner_name="Teyrano Licensed Conveyancing Desk",
        partner_reference=partner_ref,
        fee_amount=fee,
        currency=currency,
        notes=payload.notes,
        disclaimer="Teyrano coordinates with licensed conveyancers. Teyrano does not provide direct legal advice or guarantee clean title.",
    )
    db.add(req)
    await db.commit()
    await db.refresh(req)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="conveyance_request.created",
        entity=f"property:{req.property_id}",
        metadata_info={
            "conveyance_id": req.id,
            "property_id": req.property_id,
            "workspace_id": workspace.id,
            "service_type": req.service_type,
            "partner_ref": partner_ref,
            "fee": fee,
            "currency": currency,
        },
    )

    return req


@router.get("/conveyance-requests", response_model=List[ConveyanceRequestResponse])
async def list_conveyance_requests(
    deal_room_id: Optional[str] = None,
    property_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    workspace: Any = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """List conveyancing requests scoped to the caller's active workspace or matching deal room / property."""
    query = select(ConveyanceRequest).where(ConveyanceRequest.workspace_id == workspace.id)
    if deal_room_id:
        query = query.where(ConveyanceRequest.deal_room_id == deal_room_id)
    if property_id:
        query = query.where(ConveyanceRequest.property_id == property_id)
    query = query.order_by(ConveyanceRequest.created_at.desc())
    results = (await db.execute(query)).scalars().all()
    return results


"""S25 — consent-only listing intake: the endpoint the import CLI always claimed.

``teyrano_firecrawl_import.py`` writes a file of listings pulled from a site its
operator confirms they own, and prints that those homes "import into Teyrano Pro as
drafts with 0/7 checks". This is the route that sentence points at. It is **push
only**: the platform never fetches a URL, so there is no request for someone to abuse
and no server-side scraping to disclaim.

What an accepted file becomes, and what it never becomes:

* every home is a ``DRAFT`` listing on a ``SELF_DECLARED`` property, with **no**
  verification badge. ``POST /listings/{id}/go-live`` stays the only way to ACTIVE,
  and it already refuses a home with no evidence. An import cannot raise a check, so a
  file claiming ``checks_done: 7`` is reported as ignored rather than laundered.
* rows belong to the authenticated account, never to the ``agent_id`` string in the
  payload. That is the difference between an owner importing their own portfolio and
  anyone writing listings onto somebody else's account.
* consent is stored as an **assertion** with the account and the instant behind it. No
  ownership check has been run here, and the response says so — this table makes the
  claim traceable, not true.
* fields nobody stated stay empty, and the report names them: a bedroom count of 0 is
  the import tool's own placeholder for "unknown", and an area whose basis (carpet or
  built-up) was never given is held aside rather than written into a column that would
  pick a meaning for it.
* photo URLs are kept in the batch report for the owner and are not turned into media
  rows, because they are images on somebody else's server and ``GET /properties/{id}``
  is public.
* ``GET /imports/pending-review`` is the reviewer's side (S12): the imported homes nobody
  has published, each with the assertion that let it in - source URL, domain, basis, the
  account that made it and when - plus the fields the file never stated and the photo
  URLs intake held back. Platform-admin only, because the pile is cross-tenant by nature
  and an ordinary account has no business reading another account's provenance. Naming a
  basis is not a check: nothing here raises a badge, and the payload says so itself.
"""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.rbac import get_current_admin, get_current_user, log_audit_event
from app.models.listing_import import ImportSourceType, ListingImport
from app.models.models import User
from app.models.property import Listing, ListingStatus, Property, VerificationLevel
from app.schemas.imports import (
    ImportBatchResponse,
    ImportProvenance,
    ImportReviewItem,
    ImportReviewQueue,
    ListingImportBatch,
)
from app.services import import_guard

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/imports", tags=["Imports"])


def _client_ip(request: Request) -> Optional[str]:
    return request.client.host if request.client else None


def _now() -> datetime:
    return datetime.now(timezone.utc)


_REFUSAL_AS_PAYLOAD_TOO_LARGE = frozenset({"batch_too_large"})


def _refuse(result: import_guard.ImportRefused) -> HTTPException:
    """A guard refusal as 413 or 422 with a machine-readable code.

    Too much content is 413 ("the entity you sent is larger than we accept"); a
    refusal on consent or provenance is 422. FastAPI's own validation errors are 422
    too, but they carry ``detail`` as a list while a refusal carries a dict with
    ``code``, so a caller can tell "this file is not allowed here" from "this request
    was malformed" without parsing prose.
    """
    code = (
        status.HTTP_413_CONTENT_TOO_LARGE
        if result.code in _REFUSAL_AS_PAYLOAD_TOO_LARGE
        else status.HTTP_422_UNPROCESSABLE_CONTENT
    )
    return HTTPException(
        status_code=code,
        detail={"code": result.code, "reason": result.reason},
    )


def _declared_consents(payload: ListingImportBatch) -> List[str]:
    bases: List[str] = []
    if payload.consent and payload.consent.basis:
        bases.append(payload.consent.basis)
    for item in payload.listings:
        consent = item.source.consent if item.source else None
        if consent and consent.basis:
            bases.append(consent.basis)
    return bases


def _resolve_consent(payload: ListingImportBatch) -> str:
    """One basis for the whole file, or a refusal.

    A file that asserts two different rights — "I own this site" and "this is a
    public record" — is not a file with a weaker claim; it is a file whose claim is
    unknown, and unknown is a refusal rather than a default.
    """
    declared = _declared_consents(payload)
    if not declared:
        raise import_guard.ImportRefused(
            "consent_basis_missing",
            "This file states no basis for importing these homes. Teyrano records content from the "
            "owner's own site or a licensed feed, and needs the account pushing the file to say which. "
            "Nothing was imported.",
        )
    normalized = {import_guard.normalize_consent(basis) for basis in declared}
    if len(normalized) > 1:
        raise import_guard.ImportRefused(
            "consent_basis_conflict",
            f"This file states more than one basis ({', '.join(sorted(normalized))}). One file is one "
            "assertion; state a single basis and re-push.",
        )
    return normalized.pop()


def _source_text(payload: ListingImportBatch) -> str:
    return (payload.site or payload.source_url or "").strip() or next(
        (
            item.source.url
            for item in payload.listings
            if item.source and (item.source.url or "").strip()
        ),
        "",
    )


def _first(payload: ListingImportBatch, attribute: str) -> Optional[str]:
    """The first non-empty value the file carries for a batch-level detail."""
    for item in payload.listings:
        source = getattr(item, "source", None)
        value = getattr(source, attribute, None) if source else None
        if value:
            return str(value)
    return None


def _plural(count: int, singular: str, plural: Optional[str] = None) -> str:
    return f"{count} {singular if count == 1 else (plural or singular + 's')}"


def _summary(batch: ListingImport, duplicate: bool) -> str:
    """Plain language about what happened, with the limits of the claim inside it.

    Deliberately avoids the word "verified" near consent: no ownership check has been
    run, and a sentence that reads like one would be the fabrication this table exists
    to prevent.
    """
    if duplicate:
        return (
            f"This exact file was already imported by this account (batch {batch.id}). Nothing was "
            "created a second time."
        )
    parts = [
        _plural(batch.items_imported, "home") + " stored as DRAFT listings on this account, with 0 of "
        "the 7 checks recorded - a check is filed only through the verification API, never by an import."
    ]
    if batch.items_needs_fields:
        parts.append(
            _plural(batch.items_needs_fields, "entry") + " not stored because a field the database "
            "cannot leave empty was never stated; the report names each one."
        )
    if batch.items_refused:
        parts.append(_plural(batch.items_refused, "entry") + " refused; the report says why.")
    parts.append(
        f"Consent to import {batch.source_domain} is self-attested by this account on "
        f"{batch.consent_asserted_at:%Y-%m-%d} (basis: {batch.consent_basis}). No ownership check has "
        "been run, so this is a record of the assertion, not of its truth."
    )
    return " ".join(parts)


def _as_response(batch: ListingImport, duplicate: bool) -> ImportBatchResponse:
    return ImportBatchResponse(
        id=batch.id,
        source_url=batch.source_url,
        source_domain=batch.source_domain,
        source_type=batch.source_type.value,
        tool=batch.tool,
        consent_basis=batch.consent_basis,
        consent_asserted_by=batch.consent_asserted_by,
        consent_asserted_at=batch.consent_asserted_at,
        source_agent_ref=batch.source_agent_ref,
        payload_sha256=batch.payload_sha256,
        items_received=batch.items_received,
        items_imported=batch.items_imported,
        items_needs_fields=batch.items_needs_fields,
        items_refused=batch.items_refused,
        report=batch.report,
        created_at=batch.created_at,
        duplicate=duplicate,
        message=_summary(batch, duplicate),
    )


@router.post("/", response_model=ImportBatchResponse, status_code=status.HTTP_201_CREATED)
async def import_listings(
    payload: ListingImportBatch,
    request: Request,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Take one owner-supplied listing file and record where it came from.

    Guards run before anything is written, so a refused file leaves no rows at all.
    A re-post of the same content returns the original batch with ``duplicate: true``
    and a 200, which makes a retried upload harmless.
    """
    items: List[Dict[str, Any]] = [item.model_dump() for item in payload.listings]

    try:
        import_guard.check_batch_size(items)
        source_url = _source_text(payload)
        source_domain = import_guard.check_source_urls(source_url, items)
        consent_basis = _resolve_consent(payload)
    except import_guard.ImportRefused as refusal:
        # The attempt itself is worth a trail: who tried, which domain, which guard.
        # No listing text, address or photo URL is recorded here.
        await log_audit_event(
            db, current_user.id, "import.batch_refused", "listing_import",
            {"code": refusal.code, "items_received": len(items)}, ip=_client_ip(request),
        )
        await db.commit()
        raise _refuse(refusal) from refusal

    digest = import_guard.payload_sha256(payload.model_dump(mode="json"))
    existing = (await db.execute(
        select(ListingImport).where(
            ListingImport.owner_id == current_user.id,
            ListingImport.payload_sha256 == digest,
        )
    )).scalar_one_or_none()
    if existing:
        response.status_code = status.HTTP_200_OK
        return _as_response(existing, duplicate=True)

    outcomes = [import_guard.validate_item(index, item) for index, item in enumerate(items)]

    # The batch row is written and flushed *before* the draft homes exist, because every
    # home now points back at the assertion that let it in
    # (``properties.listing_import_id``) and a foreign key needs its target to be there.
    # This is still one transaction: ``log_audit_event`` below is what commits, so a
    # failure past this point leaves neither a batch nor a home behind - and the counts
    # are known here because ``outcomes`` was computed from the file, not from the rows.
    batch = ListingImport(
        owner_id=current_user.id,
        source_url=source_url,
        source_domain=source_domain,
        source_type=(
            ImportSourceType.PUBLIC_RECORD
            if consent_basis == "public_record"
            else ImportSourceType.AGENT_WEBSITE
        ),
        tool=_first(payload, "tool"),
        consent_basis=consent_basis,
        consent_asserted_by=current_user.id,
        consent_asserted_at=_now(),
        # What the file said about who confirmed it, kept verbatim for traceability.
        # Never used to attribute a row, and never inferred from anything else.
        source_agent_ref=(
            (payload.consent.confirmed_by if payload.consent else None)
            or next((item.source.consent.confirmed_by for item in payload.listings
                     if item.source and item.source.consent and item.source.consent.confirmed_by), None)
            or next((item.agent_id for item in payload.listings if item.agent_id), None)
        ),
        payload_sha256=digest,
        items_received=len(items),
        items_imported=sum(1 for o in outcomes if o.imported),
        items_needs_fields=sum(1 for o in outcomes if o.state == "needs_fields"),
        items_refused=sum(1 for o in outcomes if o.state == "refused"),
        report={},
    )
    db.add(batch)
    # The id is a column default, so it only exists once the INSERT is issued; every
    # home below and the audit entry after it name it.
    await db.flush()

    # Build the draft rows and their report entries, then hand the batch its finished
    # report in one assignment. ``report`` is a plain JSON column with no mutation
    # tracking: appending to ``batch.report["items"]`` afterwards would serialise an
    # empty list and never UPDATE it, so the batch would report "3 homes stored" while
    # the detail it names is gone.
    report_entries: List[Dict[str, Any]] = []
    for outcome in outcomes:
        entry = outcome.as_report_entry()
        if outcome.imported:
            # owner_id and seller_id are the caller. Nothing in the body can redirect
            # a row to another account.
            prop = Property(
                owner_id=current_user.id,
                verification_level=VerificationLevel.SELF_DECLARED,
                is_verified=False,
                trust_score=0,
                # The pointer a reviewer follows to ask "who said this was yours, and
                # when". Nothing about it is an approval: the home is still DRAFT with
                # zero badges, and go-live stays the only route to ACTIVE.
                listing_import_id=batch.id,
                **outcome.property_fields,
            )
            db.add(prop)
            await db.flush()
            listing = Listing(
                property_id=prop.id,
                seller_id=current_user.id,
                status=ListingStatus.DRAFT,
                listing_health_score=0,
                **outcome.listing_fields,
            )
            db.add(listing)
            await db.flush()
            entry["property_id"] = prop.id
            entry["listing_id"] = listing.id
        report_entries.append(entry)

    batch.report = {"items": report_entries}
    await log_audit_event(
        db, current_user.id, "import.batch_created", "listing_import",
        {
            "batch_id": batch.id,
            "source_domain": batch.source_domain,
            "consent_basis": batch.consent_basis,
            "items_received": batch.items_received,
            "items_imported": batch.items_imported,
            "items_needs_fields": batch.items_needs_fields,
            "items_refused": batch.items_refused,
        },
        ip=_client_ip(request),
    )
    await db.commit()
    await db.refresh(batch)
    return _as_response(batch, duplicate=False)


@router.get("/", response_model=List[ImportBatchResponse])
async def list_imports(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """This account's imports, newest first. Another account's files are not here."""
    rows = (await db.execute(
        select(ListingImport)
        .where(ListingImport.owner_id == current_user.id)
        .order_by(ListingImport.created_at.desc())
    )).scalars().all()
    return [_as_response(row, duplicate=False) for row in rows]


@router.get("/pending-review", response_model=ImportReviewQueue)
async def list_pending_import_reviews(
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """Imported homes nobody has published, each with the assertion behind it.

    The reviewer queue in ``verifications`` is built from ``VerificationRecord`` rows,
    which only exist once someone files a check - so an import that has not been touched
    yet is invisible there, which is precisely the pile that needs a decision. This read
    goes the other way: it starts from the home and follows ``listing_import_id`` back to
    the file that asserted the right to push it.

    Admin-only. The batch's own ``report`` stays owner-readable; what is exposed here is
    the provenance a reviewer has to have to decide anything at all, plus the specific
    gaps on the home in front of them - not the owner's whole file.
    """
    # One extra row fetched, so "there is more beyond this page" is a fact rather than a
    # guess: a queue_length that silently meant "the first 50" would be a number of the
    # kind this project has already had to retract.
    rows = (await db.execute(
        select(Property, ListingImport)
        .join(ListingImport, ListingImport.id == Property.listing_import_id)
        .where(Property.id.in_(
            select(Listing.property_id).where(Listing.status == ListingStatus.DRAFT)
        ))
        .order_by(Property.created_at.desc())
        .limit(limit + 1)
    )).all()
    truncated = len(rows) > limit
    rows = rows[:limit]

    # The draft listing per home, in one extra query rather than a join that could
    # multiply rows if a property ever holds more than one draft. The listing is where
    # the file's purpose, price and currency actually landed.
    drafts: Dict[str, Listing] = {}
    if rows:
        draft_rows = (await db.execute(
            select(Listing)
            .where(Listing.property_id.in_([p.id for p, _ in rows]))
            .where(Listing.status == ListingStatus.DRAFT)
            .order_by(Listing.created_at.asc())
        )).scalars().all()
        for draft in draft_rows:
            drafts.setdefault(draft.property_id, draft)

    items: List[ImportReviewItem] = []
    for prop, batch in rows:
        # The report entry for this home, found by the property id intake stamped into
        # it. Absent for a row written before that stamp existed, which is said by
        # leaving the lists empty rather than by inventing a gap.
        entry: Dict[str, Any] = next(
            (e for e in (batch.report or {}).get("items", [])
             if isinstance(e, dict) and e.get("property_id") == prop.id),
            {},
        )
        draft = drafts.get(prop.id)
        items.append(ImportReviewItem(
            property_id=prop.id,
            listing_id=draft.id if draft else None,
            title=prop.title,
            city=prop.city,
            property_type=prop.property_type.value if prop.property_type else None,
            listing_type=draft.listing_type.value if draft and draft.listing_type else None,
            asking_price=draft.asking_price if draft else None,
            currency=draft.currency if draft else None,
            bedrooms=prop.bedrooms,
            bathrooms=prop.bathrooms,
            verification_level=prop.verification_level.value if prop.verification_level else None,
            source_page=entry.get("source_page"),
            fields_not_stated=list(entry.get("fields") or []),
            warnings=list(entry.get("warnings") or []),
            photo_urls_held_not_published=list(entry.get("photo_urls") or []),
            provenance=ImportProvenance(
                listing_import_id=batch.id,
                source_url=batch.source_url,
                source_domain=batch.source_domain,
                source_type=batch.source_type.value,
                tool=batch.tool,
                consent_basis=batch.consent_basis,
                consent_asserted_by=batch.consent_asserted_by,
                consent_asserted_at=batch.consent_asserted_at,
                source_agent_ref=batch.source_agent_ref,
                assertion_note=(
                    f"Consent to import {batch.source_domain} was self-attested by account "
                    f"{batch.consent_asserted_by} on {batch.consent_asserted_at:%Y-%m-%d} "
                    f"(basis: {batch.consent_basis}). No ownership check has been run: the "
                    "domain was never queried and no DNS or TXT proof exists in this build. "
                    "An import files no check - the badges on this home, if any, are on the "
                    "verification ledger, not here."
                ),
            ),
        ))

    return ImportReviewQueue(queue_length=len(items), truncated=truncated, items=items)


@router.get("/{batch_id}", response_model=ImportBatchResponse)
async def get_import(
    batch_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """One import with its per-item report.

    Read scoped to the owner, so somebody else's batch id is absent rather than
    forbidden - a 403 would confirm that the file exists.
    """
    batch = (await db.execute(
        select(ListingImport).where(
            ListingImport.id == batch_id,
            ListingImport.owner_id == current_user.id,
        )
    )).scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Import not found")
    return _as_response(batch, duplicate=False)

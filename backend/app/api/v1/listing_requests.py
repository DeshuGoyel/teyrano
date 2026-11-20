"""Authenticated viewing agreement and private moderation; no external dispatch."""
import os
from datetime import datetime, timezone
from typing import Annotated, Literal
from fastapi import APIRouter, Depends, HTTPException, Query, Path
from sqlalchemy import exists, func, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.services.notifications import notify, administrators
from app.core.database import get_db
from app.core.rbac import get_current_user, require_platform_admin, log_audit_event
from app.models.models import User
from app.models.property import Listing, ListingStatus, Property
from app.models.listing_publication import ListingPublication
from app.models.listing_requests import ViewingAgreement, ListingIssueReport
from app.schemas.listing_requests import (
    ViewingCreate, ViewingAction, ViewingItem, ViewingPage, IssueCreate, IssueReview,
    IssueItem, IssueAdminItem, IssuePage, IssueAdminPage,
)

router = APIRouter(tags=['Listing follow-up'])
OPEN = ('requested', 'proposed')
Identifier = Annotated[str, Path(min_length=1, max_length=36, pattern=r'^[A-Za-z0-9_-]+$')]


def utc(value):
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def manager(listing, uid):
    return uid in (listing.seller_id, listing.agent_id)


def opposite_side(record, listing, uid):
    if record.proposed_by == record.buyer_id:
        return uid != record.buyer_id and manager(listing, uid)
    return uid == record.buyer_id and manager(listing, record.proposed_by)


def permitted(publication, listing):
    return bool(publication and publication.consent_verified and not publication.is_demo
                and listing.status == ListingStatus.ACTIVE)


def demo_mode():
    return settings.DEMO_MODE or os.environ.get('INVENTORY_IS_DEMO', '').strip().lower() in ('1', 'true', 'yes')


async def intake_listing(db, listing_id, user):
    row = (await db.execute(select(Listing, ListingPublication).join(
        ListingPublication, ListingPublication.listing_id == Listing.id).where(Listing.id == listing_id))).first()
    if demo_mode() or not row or not permitted(row[1], row[0]):
        raise HTTPException(404, 'Listing not available for this action')
    if manager(row[0], user.id):
        raise HTTPException(409, 'Use your listing management tools for your own listing')
    return row


def viewing_query():
    return select(ViewingAgreement, Listing, Property, ListingPublication).join(
        Listing, ViewingAgreement.listing_id == Listing.id).join(Property, Listing.property_id == Property.id).outerjoin(
        ListingPublication, ListingPublication.listing_id == Listing.id)


def viewing_item(row, uid):
    record, listing, prop, publication = row
    actionable = (permitted(publication, listing) and not demo_mode()
                  and publication.is_available is not False and not manager(listing, record.buyer_id))
    return ViewingItem(id=record.id, listing_id=listing.id, listing_title=prop.title,
        role='buyer' if record.buyer_id == uid else 'manager', status=record.status,
        proposed_at=utc(record.proposed_at), proposed_by_me=record.proposed_by == uid,
        can_accept=record.status in OPEN and opposite_side(record, listing, uid) and actionable
            and utc(record.proposed_at) > datetime.now(timezone.utc),
        listing_actionable=actionable, version=record.version,
        confirmed_at=utc(record.confirmed_at) if record.confirmed_at else None,
        created_at=utc(record.created_at), updated_at=utc(record.updated_at))


async def own_viewing(db, request_id, uid):
    row = (await db.execute(viewing_query().where(ViewingAgreement.id == request_id))).first()
    if not row or (row[0].buyer_id != uid and not manager(row[1], uid)):
        raise HTTPException(404, 'Viewing request not found')
    return row


async def unique_flush(db):
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409, 'An open record already exists; refresh your requests')


@router.post('/listings/{listing_id}/viewing-requests', response_model=ViewingItem, status_code=201)
async def create_viewing(listing_id: Identifier, payload: ViewingCreate,
                         current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    listing, publication = await intake_listing(db, listing_id, current_user)
    if publication.is_available is False:
        raise HTTPException(409, 'Listing is explicitly unavailable for viewing requests')
    record = ViewingAgreement(listing_id=listing.id, buyer_id=current_user.id,
                            proposed_by=current_user.id, proposed_at=payload.proposed_at)
    db.add(record)
    await unique_flush(db)
    await notify(db,[listing.seller_id,listing.agent_id],current_user.id,f'viewing:{record.id}:1','A buyer requested a viewing','listing-requests')
    await log_audit_event(db, current_user.id, 'viewing.requested', 'viewing_request',
                          {'request_id': record.id, 'listing_id': listing.id, 'version': record.version})
    return viewing_item(await own_viewing(db, record.id, current_user.id), current_user.id)


@router.get('/viewing-requests', response_model=ViewingPage)
async def list_viewings(scope: Literal['mine', 'incoming'] = 'mine', page: int = Query(1, ge=1),
                        limit: int = Query(20, ge=1, le=50), current_user: User = Depends(get_current_user),
                        db: AsyncSession = Depends(get_db)):
    condition = ViewingAgreement.buyer_id == current_user.id if scope == 'mine' else or_(
        Listing.seller_id == current_user.id, Listing.agent_id == current_user.id)
    query = viewing_query().where(condition)
    total = await db.scalar(select(func.count()).select_from(query.subquery()))
    offset = (page - 1) * limit
    rows = [] if offset >= total else (await db.execute(query.order_by(
        ViewingAgreement.created_at.desc(), ViewingAgreement.id).offset(offset).limit(limit))).all()
    return ViewingPage(items=[viewing_item(row, current_user.id) for row in rows], page=page, total=total)


@router.get('/viewing-requests/{request_id}', response_model=ViewingItem)
async def get_viewing(request_id: Identifier, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return viewing_item(await own_viewing(db, request_id, current_user.id), current_user.id)


@router.patch('/viewing-requests/{request_id}', response_model=ViewingItem)
async def respond_viewing(request_id: Identifier, payload: ViewingAction,
                          current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    row = await own_viewing(db, request_id, current_user.id)
    record, listing, _, publication = row
    if record.version != payload.version:
        raise HTTPException(409, 'Request changed; refresh before responding')
    if record.status in ('declined', 'cancelled'):
        raise HTTPException(409, 'This request is closed')
    now = datetime.now(timezone.utc)
    values = {'version': record.version + 1, 'updated_at': now}
    if payload.action in ('accept', 'propose'):
        if not permitted(publication, listing) or demo_mode() or publication.is_available is False or manager(listing, record.buyer_id):
            raise HTTPException(409, 'Listing no longer accepts viewing agreements')
        if record.status not in OPEN:
            raise HTTPException(409, 'Cancel the existing agreement before requesting another time')
        if payload.action == 'accept':
            if record.proposed_by not in (record.buyer_id, listing.seller_id, listing.agent_id):
                raise HTTPException(409, 'Listing representative changed; request a new proposal')
            if not opposite_side(record, listing, current_user.id):
                raise HTTPException(409, 'The other party must accept this proposal')
            if utc(record.proposed_at) <= now:
                raise HTTPException(409, 'Proposed time has passed; propose a future time')
            values.update(status='confirmed', confirmed_at=now)
        else:
            values.update(status='proposed', proposed_at=payload.proposed_at, proposed_by=current_user.id)
    elif payload.action == 'decline':
        if not manager(listing, current_user.id) or record.status not in OPEN:
            raise HTTPException(409, 'Only the owner/agent can decline an open request')
        values.update(status='declined', active_slot=None)
    else:
        values.update(status='cancelled', active_slot=None)
    # Re-check current parties in the write, not just in the preceding read.
    party = or_(ViewingAgreement.buyer_id == current_user.id, exists(select(Listing.id).where(
        Listing.id == ViewingAgreement.listing_id,
        or_(Listing.seller_id == current_user.id, Listing.agent_id == current_user.id))))
    stmt = update(ViewingAgreement).where(ViewingAgreement.id == record.id,
                                       ViewingAgreement.version == payload.version, party)
    if payload.action in ('accept', 'propose'):
        stmt = stmt.where(exists(select(Listing.id).join(ListingPublication,
            ListingPublication.listing_id == Listing.id).where(Listing.id == ViewingAgreement.listing_id,
            Listing.status == ListingStatus.ACTIVE, Listing.seller_id != ViewingAgreement.buyer_id,
            or_(Listing.agent_id.is_(None), Listing.agent_id != ViewingAgreement.buyer_id),
            ListingPublication.consent_verified.is_(True),
            ListingPublication.is_demo.is_(False), or_(ListingPublication.is_available.is_(None),
                                                       ListingPublication.is_available.is_(True)))))
    if payload.action == 'accept':
        if record.buyer_id == current_user.id:
            stmt = stmt.where(exists(select(Listing.id).where(Listing.id == ViewingAgreement.listing_id,
                or_(ViewingAgreement.proposed_by == Listing.seller_id, ViewingAgreement.proposed_by == Listing.agent_id))))
        else:
            stmt = stmt.where(ViewingAgreement.proposed_by == ViewingAgreement.buyer_id)
    result = await db.execute(stmt.values(**values).execution_options(synchronize_session=False))
    if result.rowcount != 1:
        await db.rollback()
        raise HTTPException(409, 'Request or listing changed; refresh before responding')
    await notify(db,[record.buyer_id,listing.seller_id,listing.agent_id],current_user.id,f'viewing:{record.id}:{payload.version+1}','A viewing request has an update','listing-requests')
    await log_audit_event(db, current_user.id, 'viewing.' + payload.action, 'viewing_request',
                          {'request_id': record.id, 'version': payload.version + 1})
    await db.refresh(record)
    return viewing_item(await own_viewing(db, record.id, current_user.id), current_user.id)


@router.post('/listings/{listing_id}/issue-reports', response_model=IssueItem, status_code=201)
async def create_issue(listing_id: Identifier, payload: IssueCreate,
                       current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    listing, _ = await intake_listing(db, listing_id, current_user)
    record = ListingIssueReport(listing_id=listing.id, reporter_id=current_user.id, **payload.model_dump())
    db.add(record)
    await unique_flush(db)
    await notify(db,await administrators(db),current_user.id,f'issue:{record.id}:1','A private listing report awaits review','settings')
    await log_audit_event(db, current_user.id, 'listing.issue_reported', 'listing_issue_report',
                          {'report_id': record.id, 'listing_id': listing.id, 'category': record.category})
    return record


@router.get('/listing-issue-reports', response_model=IssuePage)
async def own_issues(page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=50),
                     current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    query = select(ListingIssueReport).where(ListingIssueReport.reporter_id == current_user.id)
    total = await db.scalar(select(func.count()).select_from(query.subquery()))
    offset = (page - 1) * limit
    records = [] if offset >= total else (await db.scalars(query.order_by(
        ListingIssueReport.created_at.desc(), ListingIssueReport.id).offset(offset).limit(limit))).all()
    return IssuePage(items=records, page=page, total=total)


@router.get('/admin/listing-issue-reports', response_model=IssueAdminPage)
async def admin_issues(status: Literal['open', 'reviewing', 'resolved', 'dismissed', 'all'] = 'open',
                       page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=50),
                       current_admin: User = Depends(require_platform_admin), db: AsyncSession = Depends(get_db)):
    query = select(ListingIssueReport)
    if status != 'all':
        query = query.where(ListingIssueReport.status == status)
    total = await db.scalar(select(func.count()).select_from(query.subquery()))
    offset = (page - 1) * limit
    records = [] if offset >= total else (await db.scalars(query.order_by(
        ListingIssueReport.created_at, ListingIssueReport.id).offset(offset).limit(limit))).all()
    return IssueAdminPage(items=records, page=page, total=total)


@router.patch('/admin/listing-issue-reports/{report_id}', response_model=IssueAdminItem)
async def review_issue(report_id: Identifier, payload: IssueReview,
                       current_admin: User = Depends(require_platform_admin), db: AsyncSession = Depends(get_db)):
    record = await db.get(ListingIssueReport, report_id)
    if not record:
        raise HTTPException(404, 'Report not found')
    if record.reporter_id == current_admin.id:
        raise HTTPException(403, 'Another administrator must review your own report')
    if record.version != payload.version or record.status not in ('open', 'reviewing'):
        raise HTTPException(409, 'Report changed or is closed; refresh the queue')
    now = datetime.now(timezone.utc)
    result = await db.execute(update(ListingIssueReport).where(ListingIssueReport.id == report_id,
        ListingIssueReport.version == payload.version).values(status=payload.status, version=payload.version + 1,
        active_slot='open' if payload.status == 'reviewing' else None, reviewed_by=current_admin.id,
        reviewed_at=now, review_note=payload.reason, updated_at=now).execution_options(synchronize_session=False))
    if result.rowcount != 1:
        await db.rollback()
        raise HTTPException(409, 'Report changed; refresh the queue')
    await notify(db,[record.reporter_id],current_admin.id,f'issue:{record.id}:{payload.version+1}','Your listing report has a review update','listing-requests')
    await log_audit_event(db, current_admin.id, 'listing.issue_reviewed', 'listing_issue_report',
                          {'report_id': report_id, 'status': payload.status, 'version': payload.version + 1})
    await db.refresh(record)
    return record

"""CRM API — contacts, leads, pipelines, activities, site visits, campaigns.

Every endpoint is resolved against the caller's active workspace (verified
membership) and every query is filtered by ``workspace_id``. Object-level
authorization is enforced on reads and writes: a record that exists in another
workspace returns 404 (never leaked), and a non-member naming a foreign
workspace is rejected with 403 by the dependency. This is the server-side
tenancy boundary the frontend cannot be trusted to enforce.
"""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.rbac import get_active_workspace, log_audit_event, require_ws_editor
from app.models.crm import (
    ActivityType,
    Campaign,
    CommunicationLog,
    Contact,
    Lead,
    LeadActivity,
    LeadStatus,
    Pipeline,
    PipelineStage,
    SiteVisit,
)
from app.models.models import Membership
from app.models.property import Listing
from app.schemas.property_os import (
    CampaignCreate,
    CampaignResponse,
    CommunicationLogCreate,
    CommunicationLogResponse,
    ContactCreate,
    ContactResponse,
    ContactUpdate,
    DashboardStats,
    LeadActivityCreate,
    LeadActivityResponse,
    LeadCreate,
    LeadDetailResponse,
    LeadResponse,
    LeadUpdate,
    PipelineCreate,
    PipelineResponse,
    SiteVisitCreate,
    SiteVisitResponse,
    SiteVisitUpdate,
)

router = APIRouter(prefix="/crm", tags=["CRM"])

# Lead states that mean the pipeline for that lead is finished.
_CLOSED_STATES = (LeadStatus.WON, LeadStatus.LOST)


def _aware(dt: Optional[datetime]) -> Optional[datetime]:
    """SQLite returns tz-naive datetimes; normalize to UTC before arithmetic so
    days-to-close math never crashes on a naive-vs-aware subtraction."""
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


# ============================================================================
# Contacts
# ============================================================================

@router.post("/contacts", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
async def create_contact(
    payload: ContactCreate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Add a new contact to the active workspace directory."""
    contact = Contact(
        workspace_id=membership.workspace_id,
        owner_id=membership.user_id,
        **payload.model_dump(),
    )
    db.add(contact)
    await db.commit()
    await db.refresh(contact)
    await log_audit_event(db, membership.user_id, "crm.contact_created", "contact",
                          {"contact_id": contact.id, "workspace_id": membership.workspace_id})
    await db.commit()
    return contact


@router.get("/contacts", response_model=List[ContactResponse])
async def list_contacts(
    contact_type: Optional[str] = None,
    search: Optional[str] = None,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """List contacts within the active workspace only."""
    stmt = select(Contact).where(Contact.workspace_id == membership.workspace_id)
    if contact_type:
        stmt = stmt.where(Contact.contact_type == contact_type)
    if search:
        stmt = stmt.where(
            (Contact.first_name.ilike(f"%{search}%"))
            | (Contact.last_name.ilike(f"%{search}%"))
            | (Contact.phone.ilike(f"%{search}%"))
            | (Contact.email.ilike(f"%{search}%"))
        )
    stmt = stmt.order_by(Contact.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/contacts/{id}", response_model=ContactResponse)
async def get_contact(
    id: str,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve a contact scoped to the active workspace."""
    result = await db.execute(
        select(Contact).where(Contact.id == id, Contact.workspace_id == membership.workspace_id)
    )
    contact = result.scalar_one_or_none()
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found")
    return contact


@router.put("/contacts/{id}", response_model=ContactResponse)
async def update_contact(
    id: str,
    payload: ContactUpdate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Update a contact within the active workspace."""
    result = await db.execute(
        select(Contact).where(Contact.id == id, Contact.workspace_id == membership.workspace_id)
    )
    contact = result.scalar_one_or_none()
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(contact, key, value)
    await db.commit()
    await db.refresh(contact)
    return contact


# ============================================================================
# Pipelines & Stages
# ============================================================================

@router.post("/pipelines", response_model=PipelineResponse, status_code=status.HTTP_201_CREATED)
async def create_pipeline(
    payload: PipelineCreate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Initialize a customizable sales/leasing pipeline for the workspace."""
    pipeline = Pipeline(
        workspace_id=membership.workspace_id,
        name=payload.name,
        pipeline_type=payload.pipeline_type,
        is_default=payload.is_default,
    )
    db.add(pipeline)
    await db.flush()

    for idx, stg in enumerate(payload.stages):
        db.add(PipelineStage(
            pipeline_id=pipeline.id,
            name=stg.name,
            sort_order=stg.sort_order if stg.sort_order is not None else idx,
            color=stg.color,
            auto_actions=stg.auto_actions,
            is_won_stage=stg.is_won_stage,
            is_lost_stage=stg.is_lost_stage,
        ))

    await log_audit_event(db, membership.user_id, "crm.pipeline_created", "pipeline", {"pipeline_id": pipeline.id})
    await db.commit()
    result = await db.execute(
        select(Pipeline).where(Pipeline.id == pipeline.id).options(selectinload(Pipeline.stages))
    )
    return result.scalar_one()


@router.get("/pipelines", response_model=List[PipelineResponse])
async def list_pipelines(
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """List pipelines belonging to the active workspace, with nested stages."""
    stmt = (
        select(Pipeline)
        .where(Pipeline.workspace_id == membership.workspace_id)
        .options(selectinload(Pipeline.stages))
        .order_by(Pipeline.created_at.asc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


# ============================================================================
# Leads & Kanban
# ============================================================================

@router.post("/leads", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
async def create_lead(
    payload: LeadCreate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Register a lead. The referenced contact and pipeline must belong to the
    same workspace; the workspace is taken from the verified membership, never
    from the request body."""
    ws = membership.workspace_id
    contact = (await db.execute(
        select(Contact).where(Contact.id == payload.contact_id, Contact.workspace_id == ws)
    )).scalar_one_or_none()
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found in workspace")

    pipeline = (await db.execute(
        select(Pipeline).where(Pipeline.id == payload.pipeline_id, Pipeline.workspace_id == ws)
    )).scalar_one_or_none()
    if not pipeline:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pipeline not found in workspace")

    data = payload.model_dump()
    lead = Lead(
        workspace_id=ws,
        assigned_to=membership.user_id,
        ai_score=0.0,  # honest default; a real, explainable score is a later slice
        **data,
    )
    db.add(lead)
    await db.commit()
    await db.refresh(lead)
    await log_audit_event(db, membership.user_id, "crm.lead_created", "lead",
                          {"lead_id": lead.id, "workspace_id": ws})
    await db.commit()
    return lead


@router.get("/leads", response_model=List[LeadResponse])
async def list_leads(
    status_filter: Optional[LeadStatus] = None,
    is_hot: Optional[bool] = None,
    assigned_to: Optional[str] = None,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Browse leads within the active workspace."""
    stmt = (
        select(Lead)
        .where(Lead.workspace_id == membership.workspace_id)
        .options(selectinload(Lead.contact))
        .order_by(Lead.ai_score.desc(), Lead.created_at.desc())
    )
    if status_filter:
        stmt = stmt.where(Lead.status == status_filter)
    if is_hot is not None:
        stmt = stmt.where(Lead.is_hot == is_hot)
    if assigned_to:
        stmt = stmt.where(Lead.assigned_to == assigned_to)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/leads/kanban/{pipeline_id}")
async def get_leads_kanban(
    pipeline_id: str,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Kanban board grouping the workspace's leads by pipeline stage."""
    ws = membership.workspace_id
    pipeline = (await db.execute(
        select(Pipeline).where(Pipeline.id == pipeline_id, Pipeline.workspace_id == ws)
    )).scalar_one_or_none()
    if not pipeline:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pipeline not found in workspace")

    stages_res = await db.execute(
        select(PipelineStage).where(PipelineStage.pipeline_id == pipeline_id).order_by(PipelineStage.sort_order.asc())
    )
    stages = stages_res.scalars().all()

    board = []
    for stg in stages:
        leads_res = await db.execute(
            select(Lead)
            .where(Lead.stage_id == stg.id, Lead.workspace_id == ws)
            .options(selectinload(Lead.contact))
            .order_by(Lead.ai_score.desc())
        )
        leads = leads_res.scalars().all()
        board.append({
            "stage_id": stg.id,
            "stage_name": stg.name,
            "color": stg.color,
            "count": len(leads),
            "leads": [LeadResponse.model_validate(l).model_dump() for l in leads],
        })
    return {"pipeline_id": pipeline_id, "columns": board}


@router.get("/leads/{id}", response_model=LeadDetailResponse)
async def get_lead_detail(
    id: str,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Full lead dossier, scoped to the active workspace."""
    stmt = (
        select(Lead)
        .where(Lead.id == id, Lead.workspace_id == membership.workspace_id)
        .options(selectinload(Lead.contact), selectinload(Lead.activities), selectinload(Lead.listing))
    )
    result = await db.execute(stmt)
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    return lead


@router.put("/leads/{id}", response_model=LeadResponse)
async def update_lead(
    id: str,
    payload: LeadUpdate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Update a lead within the active workspace."""
    result = await db.execute(
        select(Lead).where(Lead.id == id, Lead.workspace_id == membership.workspace_id)
    )
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(lead, key, value)

    # A lead that just became WON is dated: the transition is the closure event,
    # and an undated closure cannot be attributed to a period (the dashboard's
    # monthly KPIs would silently drop it). An explicitly supplied close date is
    # respected; this only fills the gap when none was given.
    if lead.status == LeadStatus.WON and lead.actual_close_date is None:
        lead.actual_close_date = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(lead)
    return lead


@router.post("/leads/{id}/activities", response_model=LeadActivityResponse, status_code=status.HTTP_201_CREATED)
async def add_lead_activity(
    id: str,
    payload: LeadActivityCreate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Log a call, message, visit or note against a lead in this workspace."""
    ws = membership.workspace_id
    lead = (await db.execute(
        select(Lead).where(Lead.id == id, Lead.workspace_id == ws)
    )).scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")

    data = payload.model_dump()
    metadata_info = data.pop("metadata_info", None)
    activity = LeadActivity(
        lead_id=id,
        user_id=membership.user_id,
        metadata_json=metadata_info,
        **data,
    )
    db.add(activity)
    await db.commit()
    await db.refresh(activity)
    return activity


# ============================================================================
# Site Visits & Inspections
# ============================================================================

@router.post("/site-visits", response_model=SiteVisitResponse, status_code=status.HTTP_201_CREATED)
async def schedule_site_visit(
    payload: SiteVisitCreate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Book a site visit. The linked lead must belong to this workspace."""
    ws = membership.workspace_id
    lead = (await db.execute(
        select(Lead).where(Lead.id == payload.lead_id, Lead.workspace_id == ws)
    )).scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found in workspace")

    visit = SiteVisit(
        lead_id=payload.lead_id,
        listing_id=payload.listing_id,
        visitor_id=membership.user_id,
        status="scheduled",
        scheduled_at=payload.scheduled_at,
        agent_notes=payload.agent_notes,
    )
    db.add(visit)
    await db.commit()
    await db.refresh(visit)
    return visit


@router.get("/site-visits", response_model=List[SiteVisitResponse])
async def list_site_visits(
    status_filter: Optional[str] = None,
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """List visits for leads in the active workspace (SiteVisit has no direct
    workspace_id, so it is scoped through its lead)."""
    stmt = (
        select(SiteVisit)
        .join(Lead, SiteVisit.lead_id == Lead.id)
        .where(Lead.workspace_id == membership.workspace_id)
        .order_by(SiteVisit.scheduled_at.desc())
    )
    if status_filter:
        stmt = stmt.where(SiteVisit.status == status_filter)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.put("/site-visits/{id}", response_model=SiteVisitResponse)
async def update_site_visit(
    id: str,
    payload: SiteVisitUpdate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Record inspection feedback for a visit in this workspace."""
    ws = membership.workspace_id
    visit = (await db.execute(
        select(SiteVisit).join(Lead, SiteVisit.lead_id == Lead.id)
        .where(SiteVisit.id == id, Lead.workspace_id == ws)
    )).scalar_one_or_none()
    if not visit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Site visit not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(visit, key, value)
    await db.commit()
    await db.refresh(visit)
    return visit


# ============================================================================
# Campaigns & Omnichannel Comms
# ============================================================================

@router.post("/campaigns", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED)
async def create_campaign(
    payload: CampaignCreate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Create an outreach campaign for the active workspace."""
    campaign = Campaign(
        workspace_id=membership.workspace_id,
        status="draft",
        **payload.model_dump(),
    )
    db.add(campaign)
    await db.commit()
    await db.refresh(campaign)
    return campaign


@router.get("/campaigns", response_model=List[CampaignResponse])
async def list_campaigns(
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """List campaigns belonging to the active workspace."""
    stmt = (
        select(Campaign)
        .where(Campaign.workspace_id == membership.workspace_id)
        .order_by(Campaign.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("/communications", response_model=CommunicationLogResponse, status_code=status.HTTP_201_CREATED)
async def log_communication(
    payload: CommunicationLogCreate,
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Log an inbound/outbound message against a contact in this workspace."""
    ws = membership.workspace_id
    contact = (await db.execute(
        select(Contact).where(Contact.id == payload.contact_id, Contact.workspace_id == ws)
    )).scalar_one_or_none()
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found in workspace")

    data = payload.model_dump()
    metadata_info = data.pop("metadata_info", None)
    entry = CommunicationLog(
        workspace_id=ws,
        user_id=membership.user_id,
        metadata_json=metadata_info,
        **data,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return entry


# ============================================================================
# Dashboard (real, workspace-scoped aggregates — no fabricated numbers)
# ============================================================================

@router.get("/dashboard", response_model=DashboardStats)
async def get_crm_dashboard(
    membership: Membership = Depends(get_active_workspace),
    db: AsyncSession = Depends(get_db),
):
    """Executive CRM telemetry computed from this workspace's real data."""
    ws = membership.workspace_id

    total_leads = (await db.execute(
        select(func.count(Lead.id)).where(Lead.workspace_id == ws)
    )).scalar() or 0

    active_leads = (await db.execute(
        select(func.count(Lead.id)).where(
            Lead.workspace_id == ws, Lead.status.notin_(_CLOSED_STATES)
        )
    )).scalar() or 0

    deals_in_progress = (await db.execute(
        select(func.count(Lead.id)).where(
            Lead.workspace_id == ws,
            Lead.status.in_([LeadStatus.NEGOTIATING, LeadStatus.OFFER_MADE]),
        )
    )).scalar() or 0

    won_leads = (await db.execute(
        select(Lead).where(Lead.workspace_id == ws, Lead.status == LeadStatus.WON)
    )).scalars().all()
    closed_count = len(won_leads)  # all-time, drives the lifetime conversion rate

    # deals_closed_month / revenue_month are genuinely monthly: only closures we
    # can date to this UTC calendar month count. A won lead with no close date is
    # not silently counted as "this month" (that was the defect - the fields were
    # named for a period but summed all-time).
    month_start = datetime.now(timezone.utc).replace(
        day=1, hour=0, minute=0, second=0, microsecond=0
    )
    won_this_month = [
        l for l in won_leads
        if l.actual_close_date and _aware(l.actual_close_date) >= month_start
    ]
    revenue_month = float(sum((l.deal_value or 0.0) for l in won_this_month))

    # Average days-to-close across all dated won leads (a lifetime metric; the
    # name claims no period, so it stays all-time).
    close_durations = [
        (_aware(l.actual_close_date) - _aware(l.created_at)).days
        for l in won_leads
        if l.actual_close_date and l.created_at
    ]
    avg_closing_days = round(sum(close_durations) / len(close_durations), 1) if close_durations else 0.0

    # Listings this workspace's leads actively engage with (Listing has no
    # workspace_id, so scope honestly through leads rather than over-claim).
    total_listings = (await db.execute(
        select(func.count(func.distinct(Lead.listing_id))).where(
            Lead.workspace_id == ws, Lead.listing_id.isnot(None)
        )
    )).scalar() or 0

    conversion_rate = round((closed_count / total_leads) * 100, 2) if total_leads else 0.0

    return DashboardStats(
        total_listings=total_listings,
        active_leads=active_leads,
        deals_in_progress=deals_in_progress,
        deals_closed_month=len(won_this_month),
        revenue_month=revenue_month,
        avg_closing_days=avg_closing_days,
        conversion_rate=conversion_rate,
    )

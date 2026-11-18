"""Shared buyer-inquiry logic.

Single implementation of "turn a buyer's interest in a listing into a CRM Lead
inside the listing owner's workspace." Both the public HTTP inquiry route and
an approved AI-agent action call this, so an agent never takes a different
(inventable) path than a human clicking the button. The function flushes but
does NOT commit — the caller owns the transaction boundary.
"""

from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.models.models import Membership, User
from app.models.property import Listing, ListingStatus
from app.models.crm import (
    Lead,
    Contact,
    LeadStatus,
    LeadSource,
    Pipeline,
    PipelineStage,
    PipelineType,
)


async def create_listing_inquiry(
    db: AsyncSession,
    listing_id: str,
    inquirer: User,
    notes: Optional[str] = None,
) -> Lead:
    """Create a Contact + Lead in the listing owner's workspace.

    Returns the uncommitted Lead. Raises 404 (no listing), 400 (owner
    self-inquiry), or 409 (owner has no workspace to receive the lead)."""
    stmt = select(Listing).where(Listing.id == listing_id, Listing.status == ListingStatus.ACTIVE).options(selectinload(Listing.property))
    listing = (await db.execute(stmt)).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")

    owner_id = listing.agent_id or listing.seller_id
    if inquirer.id == owner_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot inquire on your own listing",
        )

    # Route the lead into the owner's real workspace (earliest membership).
    owner_ws = (await db.execute(
        select(Membership)
        .where(Membership.user_id == owner_id)
        .order_by(Membership.created_at.asc())
        .limit(1)
    )).scalar_one_or_none()
    if not owner_ws:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Listing owner has no workspace to receive inquiries",
        )
    workspace_id = owner_ws.workspace_id

    # Reuse the buyer's contact only within the owner's workspace — a global
    # email lookup would hand one workspace another's contact record.
    contact = (await db.execute(
        select(Contact).where(
            Contact.workspace_id == workspace_id,
            Contact.email == inquirer.email,
            Contact.owner_id == owner_id,
        )
    )).scalar_one_or_none()
    if not contact:
        name_parts = (inquirer.name or "").split(" ", 1)
        contact = Contact(
            workspace_id=workspace_id,
            owner_id=owner_id,
            first_name=name_parts[0] if name_parts else "Buyer",
            last_name=name_parts[1] if len(name_parts) > 1 else "",
            email=inquirer.email,
            contact_type="buyer",
            source=LeadSource.PLATFORM,
        )
        db.add(contact)
        await db.flush()

    # Find or create an inbound-inquiry pipeline inside that workspace,
    # so stage_id always references a real PipelineStage row.
    pipeline = (await db.execute(
        select(Pipeline)
        .where(Pipeline.workspace_id == workspace_id)
        .order_by(Pipeline.is_default.desc(), Pipeline.created_at.asc())
    )).scalars().first()
    if not pipeline:
        pipeline = Pipeline(
            workspace_id=workspace_id,
            name="Inbound Inquiries",
            pipeline_type=PipelineType.BUYING,
            is_default=True,
        )
        db.add(pipeline)
        await db.flush()

    stage = (await db.execute(
        select(PipelineStage)
        .where(PipelineStage.pipeline_id == pipeline.id)
        .order_by(PipelineStage.sort_order.asc())
        .limit(1)
    )).scalar_one_or_none()
    if not stage:
        stage = PipelineStage(pipeline_id=pipeline.id, name="New Inquiry", sort_order=0)
        db.add(stage)
        await db.flush()

    listing.inquiry_count += 1
    new_lead = Lead(
        workspace_id=workspace_id,
        contact_id=contact.id,
        listing_id=listing.id,
        property_id=listing.property_id,
        pipeline_id=pipeline.id,
        stage_id=stage.id,
        assigned_to=owner_id,
        source=LeadSource.PLATFORM,
        status=LeadStatus.NEW,
        # budget_min/budget_max stay NULL: the buyer stated no budget in an
        # inquiry, and the asking price is a fact about the listing, not about
        # them. Writing it here made the CRM show the seller's own number
        # labelled as the buyer's ceiling. The UI renders NULL as "—", which
        # is the honest answer; an agent records a told budget on the lead.
        requirements_text=notes or f"Inquiry for {listing.property.title if listing.property else 'Property'}",
        ai_score=0.0,
        is_hot=False,
    )
    db.add(new_lead)
    await db.flush()
    return new_lead

"""Agent economy API: storefronts, reputation, mandates, co-broking, tiers.

Three integrity rules govern this whole surface, and each one replaces a hole
that used to exist here:

1. **Reputation is earned and derived.** A review may only be written by a real
   counterparty, once, and the storefront rating is recomputed as an aggregate of
   the review rows that exist — never incremented in place, which previously let
   repeated writes drift or dictate the score. A "verified deal" badge is set
   server-side from a real closed deal room the agent actually worked on; a
   client can never ask for it.
2. **A paid tier is charged for.** Subscriptions debit the caller's workspace
   credit wallet in the same transaction that raises the profile tier, so an
   unpurchased upgrade is impossible and a failed charge leaves the tier alone.
3. **Mandates and splits describe reality.** A mandate can only be granted by
   the property's owner (so no brokerage can self-declare an engagement), an
   active exclusive is unique per property, and a co-broke split is stored as
   complementary halves that only the named co-broker can accept.

Writes are always scoped to the authenticated principal (their own profile, their
own listings, their own deals), so one agent cannot touch another's records.
"""

from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import String, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.rbac import (
    get_current_user,
    log_audit_event,
    require_platform_admin,
    require_ws_editor,
)
from app.models.agent_profile import (
    AgentApplication,
    AgentApplicationStatus,
    AgentProfile,
    AgentReview,
    AgentSubscription,
    AgentTier,
    CoBrokeAgreement,
    Mandate,
    MandateStatus,
)
from app.models.deal import DealRoom, DealStage
from app.models.models import Membership, User
from app.models.property import Listing, Property
from app.schemas.property_os import (
    AgentApplicationAdminResponse,
    AgentApplicationCreate,
    AgentApplicationReceived,
    AgentLicenseVerificationReview,
    AgentLicenseReviewQueueItem,
    AgentProfileCreate,
    AgentProfileResponse,
    AgentProfileUpdate,
    AgentReviewCreate,
    AgentReviewResponse,
    AgentSubscriptionCreate,
    AgentSubscriptionResponse,
    CoBrokeCreate,
    CoBrokeResponse,
    ListingResponse,
    MandateCreate,
    MandateResponse,
)
from app.services import agent_economy
from app.services import wallet as wallet_service

router = APIRouter(prefix="/agents", tags=["Agents"])

OPEN_CO_BROKE_STATES = ("proposed", "accepted", "active")


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _aware(dt: Optional[datetime]) -> Optional[datetime]:
    """SQLite hands back naive datetimes; normalize before comparing."""
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


async def _profile_or_404(db: AsyncSession, agent_id: str) -> AgentProfile:
    profile = (await db.execute(
        select(AgentProfile).where(AgentProfile.id == agent_id)
    )).scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    return profile


async def _my_profile(db: AsyncSession, user: User) -> AgentProfile:
    """The caller's own brokerage profile — required before any of the B2B
    surfaces (mandates, co-broke, paid tiers) can be used."""
    profile = (await db.execute(
        select(AgentProfile).where(AgentProfile.user_id == user.id)
    )).scalar_one_or_none()
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Register an agent profile first (POST /agents/profile)",
        )
    return profile


# ============================================================================
# Founding-seat funnel (public application + admin review)
# ============================================================================


# The one human-facing promise the form is allowed to make. It describes the
# follow-up the platform performs by hand, not an automated action, so it must
# never be reworded into a guarantee a seat has been reserved.
FOUNDING_NEXT_STEP = "We call within 2 working days"


@router.post("/founding-apply", response_model=AgentApplicationReceived, status_code=status.HTTP_201_CREATED)
async def apply_founding_seat(
    payload: AgentApplicationCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Public founding-seat application. Anonymous: it writes one
    ``agent_applications`` row and grants no access, so it sits outside the
    authenticated surface entirely (see test_route_auth_policy allowlist).

    Two non-obvious behaviours, both deliberate:

    - **Honeypot.** A non-empty ``website`` is a bot. We return the same 201
      envelope a real applicant sees and store nothing, so the reply teaches the
      bot nothing about which field was the trap. This is not the honesty
      contract's "write failed loudly" case: a spam submission was never a
      legitimate write the caller expected to persist.
    - **One application per address per 24h.** A genuine double-submit (or a
      human retrying a form that seemed to hang) is refused with 409 rather than
      silently becoming a second row the admin then has to de-duplicate by hand.
    """
    if payload.website:
        return AgentApplicationReceived(
            id="refused", status="received", next_step=FOUNDING_NEXT_STEP
        )

    # Compare the newest prior application in Python: SQLite's tz handling on a
    # ``created_at >=`` bound is unreliable, and the address is indexed, so this
    # is a single cheap lookup that behaves identically across dialects.
    latest = (await db.execute(
        select(AgentApplication)
        .where(AgentApplication.email == payload.email)
        .order_by(AgentApplication.created_at.desc())
        .limit(1)
    )).scalar_one_or_none()
    if latest is not None and _aware(latest.created_at) is not None:
        if _aware(latest.created_at) >= _now() - timedelta(hours=24):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An application for this email was received in the last 24 hours.",
            )

    application = AgentApplication(
        **payload.model_dump(exclude={"website"}),
        status=AgentApplicationStatus.NEW.value,
    )
    db.add(application)
    await db.flush()
    await log_audit_event(
        db, None, "agent.founding_apply", "agent_application",
        {"application_id": application.id, "email": payload.email, "plan": payload.plan},
        ip=(request.client.host if request.client else None),
    )
    await db.refresh(application)
    return AgentApplicationReceived(
        id=application.id, status="received", next_step=FOUNDING_NEXT_STEP
    )


@router.get("/applications", response_model=List[AgentApplicationAdminResponse])
async def list_founding_applications(
    _admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Platform-admin review of the founding-seat funnel. Cross-tenant by
    definition (applicants are not in any workspace), so it is gated on the
    is_admin flag, not a workspace role."""
    rows = (await db.execute(
        select(AgentApplication).order_by(AgentApplication.created_at.desc())
    )).scalars().all()
    return list(rows)


@router.get("/admin/license-verification-queue", response_model=List[AgentLicenseReviewQueueItem])
async def list_agent_license_review_queue(
    current_admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Return only unverified profiles with a submitted license number/country.

    This is a private review queue, not public discovery or the unrelated
    founding-seat application list. Project only the fields an administrator
    needs to identify the submitted license and omit their own profile.
    """
    rows = await db.execute(
        select(
            AgentProfile.id.label("agent_id"),
            AgentProfile.display_name,
            AgentProfile.license_number,
            AgentProfile.license_country,
            AgentProfile.license_state,
        )
        .where(
            AgentProfile.user_id != current_admin.id,
            AgentProfile.license_verified.is_(False),
            AgentProfile.verified_at.is_(None),
            func.trim(AgentProfile.license_number) != "",
            func.trim(AgentProfile.license_country) != "",
        )
        .order_by(AgentProfile.created_at.asc(), AgentProfile.id.asc())
    )
    return [AgentLicenseReviewQueueItem.model_validate(row) for row in rows.mappings().all()]


@router.post("/admin/profiles/{agent_id}/license-verification")
async def review_agent_license(
    agent_id: str,
    payload: AgentLicenseVerificationReview,
    request: Request,
    current_admin: User = Depends(require_platform_admin),
    db: AsyncSession = Depends(get_db),
):
    """Record a human platform-admin decision; never auto-approve an agent.

    ``evidence_reference`` is a human-supplied pointer, not proof validated by this
    API. This route is deliberately separate from public agent/profile operations,
    and an administrator cannot review their own agent profile.
    """
    profile = (await db.execute(
        select(AgentProfile).where(AgentProfile.id == agent_id).with_for_update()
    )).scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    if profile.user_id == current_admin.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="A platform administrator cannot review their own agent profile",
        )

    if payload.decision == "approve":
        if profile.license_verified or profile.verified_at is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This license is already verified; revoke it before another approval",
            )
        if not (profile.license_number or "").strip() or not (profile.license_country or "").strip():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A license number and country are required before review",
            )
        profile.license_verified = True
        profile.verified_at = _now()
        action = "agent.license_verification.approved"
    else:
        if not profile.license_verified:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This license is not currently verified",
            )
        profile.license_verified = False
        profile.verified_at = None
        action = "agent.license_verification.revoked"

    audit = await log_audit_event(
        db,
        current_admin.id,
        action,
        "agent_profile",
        {
            "agent_id": profile.id,
            "target_user_id": profile.user_id,
            "decision": payload.decision,
            "evidence_reference": payload.evidence_reference,
            "reason": payload.reason,
        },
        ip=request.client.host if request.client else None,
    )
    await db.refresh(profile)
    return {
        "agent_id": profile.id,
        "decision": payload.decision,
        "license_verified": profile.license_verified,
        "verified_at": profile.verified_at,
        "actor_user_id": current_admin.id,
        "evidence_reference": payload.evidence_reference,
        "reason": payload.reason,
        "audit_event_id": audit.id,
        "recorded_at": audit.created_at,
        "evidence_note": "The evidence reference was supplied by the reviewer and was not independently validated by this API.",
    }


# ============================================================================
# Agent Profile & Discovery
# ============================================================================

@router.post("/profile", response_model=AgentProfileResponse, status_code=status.HTTP_201_CREATED)
async def create_agent_profile(
    payload: AgentProfileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register agent profile with professional licensing & area expertise."""
    existing_res = await db.execute(select(AgentProfile).where(AgentProfile.user_id == current_user.id))
    if existing_res.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Profile already exists for user")

    profile = AgentProfile(
        user_id=current_user.id,
        tier=AgentTier.FREE,
        **payload.model_dump(),
    )
    db.add(profile)
    await db.commit()
    await db.refresh(profile)
    return profile


@router.get("/profile/me", response_model=AgentProfileResponse)
async def get_my_agent_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve logged-in agent's storefront and credentials."""
    stmt = select(AgentProfile).where(AgentProfile.user_id == current_user.id)
    result = await db.execute(stmt)
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent profile not found")
    return profile


@router.put("/profile", response_model=AgentProfileResponse)
async def update_my_agent_profile(
    payload: AgentProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update profile details, bio, and service coverage zones.

    Deliberately does not accept ``tier``, ``rating`` or ``review_count``: the
    first is bought through /subscriptions and the last two are derived from
    review rows, so neither can be edited into existence here.
    """
    stmt = select(AgentProfile).where(AgentProfile.user_id == current_user.id)
    result = await db.execute(stmt)
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent profile not found")

    changes = payload.model_dump(exclude_unset=True)
    license_fields = ("license_number", "license_country", "license_state")
    if profile.license_verified and any(
        field in changes and changes[field] != getattr(profile, field)
        for field in license_fields
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A verified license cannot be changed until a platform administrator revokes its verification",
        )

    for key, value in changes.items():
        setattr(profile, key, value)
    await db.commit()
    await db.refresh(profile)
    return profile


@router.get("/search", response_model=List[AgentProfileResponse])
async def search_agents(
    city: Optional[str] = None,
    country: Optional[str] = None,
    specialization: Optional[str] = None,
    language: Optional[str] = None,
    min_rating: Optional[float] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Find verified local agents with auditable closing performance.

    Every filter is applied server-side. ``city``/``specialization``/``language``
    match inside the profile's JSON arrays (stored as text in the column), so a
    browse that promises "agents in Pune" never silently returns agents who do
    not serve it.
    """
    stmt = select(AgentProfile).where(AgentProfile.is_active == True)  # noqa: E712
    if country:
        stmt = stmt.where(AgentProfile.license_country == country.upper())
    if city:
        stmt = stmt.where(AgentProfile.service_areas.cast(String).ilike(f'%"{city}"%'))
    if specialization:
        stmt = stmt.where(AgentProfile.specializations.cast(String).ilike(f'%"{specialization}"%'))
    if language:
        stmt = stmt.where(AgentProfile.languages.cast(String).ilike(f'%"{language}"%'))
    if min_rating is not None:
        stmt = stmt.where(AgentProfile.rating >= min_rating)
    stmt = stmt.order_by(AgentProfile.rating.desc(), AgentProfile.deals_closed.desc()).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/{agent_id}", response_model=AgentProfileResponse)
async def get_agent_public_profile(
    agent_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Public storefront card: derived rating, review count, and completed-deal count."""
    stmt = select(AgentProfile).where(AgentProfile.id == agent_id)
    result = await db.execute(stmt)
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")
    return profile


@router.get("/{agent_id}/listings", response_model=List[ListingResponse])
async def get_agent_listings(
    agent_id: str,
    db: AsyncSession = Depends(get_db),
):
    """Get all active listings managed by this agent."""
    agent_res = await db.execute(select(AgentProfile).where(AgentProfile.id == agent_id))
    agent = agent_res.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")

    stmt = select(Listing).where(Listing.agent_id == agent.user_id, Listing.status == "active").options(selectinload(Listing.property))
    result = await db.execute(stmt)
    return result.scalars().all()


# ============================================================================
# Reputation — reviews are written by real counterparties, ratings are derived
# ============================================================================

async def _resolve_deal_link(
    db: AsyncSession, agent: AgentProfile, reviewer: User, deal_room_id: str
) -> tuple:
    """Validate a review's deal evidence and decide whether it earns the badge.

    Returns ``(deal_room, is_verified)``. The room must exist, the reviewer must
    actually be a party to it, and the agent must be connected to it — otherwise
    a real closed deal could be pasted onto an unrelated storefront as fake
    proof. A room that has not reached COMPLETED still supports an honest review;
    it simply does not certify one.
    """
    room = (await db.execute(
        select(DealRoom).where(DealRoom.id == deal_room_id).options(selectinload(DealRoom.participants))
    )).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal room not found")

    is_party = reviewer.id in (room.buyer_id, room.seller_id) or any(
        p.user_id == reviewer.id and p.is_active for p in room.participants
    )
    if not is_party:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a party to that deal can review it",
        )

    # Loaded explicitly rather than through a relationship: lazy IO inside an
    # async request would raise MissingGreenlet.
    listing = (await db.execute(
        select(Listing).where(Listing.id == room.listing_id)
    )).scalar_one_or_none()
    agent_is_connected = listing is not None and listing.agent_id == agent.user_id
    if not agent_is_connected:
        agent_is_connected = any(
            p.user_id == agent.user_id and p.is_active and p.role in ("buyer_agent", "seller_agent")
            for p in room.participants
        )
    if not agent_is_connected:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="That deal room does not involve this agent",
        )

    return room, room.current_stage == DealStage.COMPLETED


@router.post("/{agent_id}/reviews", response_model=AgentReviewResponse, status_code=status.HTTP_201_CREATED)
async def submit_agent_review(
    agent_id: str,
    payload: AgentReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Dual-rated transaction review for broker accountability."""
    agent = await _profile_or_404(db, agent_id)

    if agent.user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="An agent cannot review their own storefront",
        )

    # One review per reviewer per agent — per deal when a deal is cited, so
    # neither a single reviewer nor a single transaction can move the score
    # more than once.
    dup = select(AgentReview.id).where(
        AgentReview.agent_id == agent.id, AgentReview.reviewer_id == current_user.id
    )
    dup = dup.where(
        AgentReview.deal_room_id == payload.deal_room_id
        if payload.deal_room_id
        else AgentReview.deal_room_id.is_(None)
    )
    if (await db.execute(dup.limit(1))).scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "You have already reviewed this agent on that transaction" if payload.deal_room_id
                else "You have already reviewed this agent; unverified reviews are limited to one per person"
            ),
        )

    room, verified = (None, False)
    if payload.deal_room_id:
        room, verified = await _resolve_deal_link(db, agent, current_user, payload.deal_room_id)

    review = AgentReview(
        agent_id=agent.id,
        reviewer_id=current_user.id,
        deal_room_id=room.id if room else None,
        role_of_reviewer=payload.role_of_reviewer,
        rating=payload.rating,
        communication_rating=payload.communication_rating,
        knowledge_rating=payload.knowledge_rating,
        negotiation_rating=payload.negotiation_rating,
        responsiveness_rating=payload.responsiveness_rating,
        review_text=payload.review_text,
        is_verified_deal=verified,
    )
    db.add(review)
    await db.flush()

    # Derived, not incremented: the storefront number is whatever the stored
    # reviews average to, right now.
    await agent_economy.recompute_rating(db, agent.id)
    await log_audit_event(
        db, current_user.id, "agent.review.create", "agent_profile",
        {"agent_id": agent.id, "rating": payload.rating, "verified_deal": verified},
    )
    await db.commit()
    await db.refresh(review)
    return review


@router.get("/{agent_id}/reviews")
async def list_agent_reviews(
    agent_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Public review feed with the provenance behind the score.

    ``verified_review_count`` is published next to ``rating`` so a buyer can see
    how much of a storefront's reputation rests on closed transactions rather
    than anonymous stars.
    """
    agent = await _profile_or_404(db, agent_id)
    rows = (await db.execute(
        select(AgentReview)
        .where(AgentReview.agent_id == agent.id)
        .order_by(AgentReview.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )).scalars().all()
    return {
        "agent_id": agent.id,
        "rating": agent.rating,
        "review_count": agent.review_count,
        "verified_review_count": await agent_economy.verified_review_count(db, agent.id),
        "results": [AgentReviewResponse.model_validate(r) for r in rows],
    }



from app.api.v1.agent_commercial import router as _commercial_router
router.include_router(_commercial_router)

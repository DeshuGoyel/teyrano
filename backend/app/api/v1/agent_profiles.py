from typing import List, Optional
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event
from app.models.models import User
from app.models.property import Listing
from app.models.agent_profile import (
    AgentProfile,
    AgentReview,
    Mandate,
    CoBrokeAgreement,
    AgentSubscription,
    AgentTier,
    MandateStatus,
)
from app.schemas.property_os import (
    AgentProfileCreate,
    AgentProfileUpdate,
    AgentProfileResponse,
    AgentReviewCreate,
    AgentReviewResponse,
    MandateCreate,
    MandateResponse,
    CoBrokeCreate,
    CoBrokeResponse,
    AgentSubscriptionCreate,
    AgentSubscriptionResponse,
    ListingResponse,
)

router = APIRouter(prefix="/agents", tags=["Agents"])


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
    """Update profile details, bio, and service coverage zones."""
    stmt = select(AgentProfile).where(AgentProfile.user_id == current_user.id)
    result = await db.execute(stmt)
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent profile not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(profile, key, value)
    await db.commit()
    await db.refresh(profile)
    return profile


@router.get("/search", response_model=List[AgentProfileResponse])
async def search_agents(
    city: Optional[str] = None,
    country: Optional[str] = None,
    specialization: Optional[str] = None,
    min_rating: Optional[float] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """Find verified local agents with auditable closing performance."""
    stmt = select(AgentProfile).where(AgentProfile.is_active == True)
    if country:
        stmt = stmt.where(AgentProfile.license_country == country.upper())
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
    """Public storefront card: track record, rating, closed volume."""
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


@router.post("/{agent_id}/reviews", response_model=AgentReviewResponse, status_code=status.HTTP_201_CREATED)
async def submit_agent_review(
    agent_id: str,
    payload: AgentReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Dual-rated transaction review for broker accountability."""
    stmt = select(AgentProfile).where(AgentProfile.id == agent_id)
    res = await db.execute(stmt)
    agent = res.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found")

    rev = AgentReview(
        agent_id=agent_id,
        reviewer_id=current_user.id,
        is_verified_deal=bool(payload.deal_room_id),
        **payload.model_dump(),
    )
    db.add(rev)

    # Recalculate agent rating
    agent.review_count += 1
    agent.rating = round(((agent.rating * (agent.review_count - 1)) + payload.rating) / agent.review_count, 2)

    await db.commit()
    await db.refresh(rev)
    return rev


# ============================================================================
# Mandates & Co-Broking Network
# ============================================================================

@router.post("/mandates", response_model=MandateResponse, status_code=status.HTTP_201_CREATED)
async def create_mandate(
    payload: MandateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register exclusive or open seller mandate agreement."""
    agent_stmt = select(AgentProfile).where(AgentProfile.user_id == current_user.id)
    agent_res = await db.execute(agent_stmt)
    agent = agent_res.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only registered agents can create mandates")

    mandate = Mandate(
        agent_id=agent.id,
        status=MandateStatus.ACTIVE,
        **payload.model_dump(),
    )
    db.add(mandate)
    await db.commit()
    await db.refresh(mandate)
    return mandate


@router.post("/co-broke", response_model=CoBrokeResponse, status_code=status.HTTP_201_CREATED)
async def create_co_broke_agreement(
    payload: CoBrokeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Lead Pass System: pre-agree commission split between listing and selling agents."""
    agent_stmt = select(AgentProfile).where(AgentProfile.user_id == current_user.id)
    agent_res = await db.execute(agent_stmt)
    agent = agent_res.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Must be registered agent")

    cobroke = CoBrokeAgreement(
        listing_agent_id=agent.id,
        status="proposed",
        **payload.model_dump(),
    )
    db.add(cobroke)
    await db.commit()
    await db.refresh(cobroke)
    return cobroke


# ============================================================================
# Subscriptions
# ============================================================================

@router.get("/subscriptions/plans")
async def get_subscription_plans():
    """List agent operating system subscription tiers."""
    return [
        {
            "tier": "free",
            "name": "Community Agent",
            "price_usd": 0.0,
            "features": ["Unlimited free listings", "Basic CRM leads", "Standard profile", "Deal Room basic"],
        },
        {
            "tier": "pro",
            "name": "Pro Broker OS",
            "price_usd": 29.0,
            "features": ["AI Video generator", "Lead Pass co-broking", "AI Lead scoring", "WhatsApp CRM sync", "Property Passport priority"],
        },
        {
            "tier": "elite",
            "name": "Elite Brokerage",
            "price_usd": 99.0,
            "features": ["Dedicated Concierge", "Featured algorithmic placement", "Multi-agent team routing", "Unlimited AI valuation reports"],
        },
    ]


@router.post("/subscriptions", response_model=AgentSubscriptionResponse, status_code=status.HTTP_201_CREATED)
async def create_subscription(
    payload: AgentSubscriptionCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upgrade agent operating tier."""
    agent_stmt = select(AgentProfile).where(AgentProfile.user_id == current_user.id)
    agent_res = await db.execute(agent_stmt)
    agent = agent_res.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Agent profile required")

    sub = AgentSubscription(
        agent_id=agent.id,
        tier=payload.tier,
        price_amount=29.0 if payload.tier == AgentTier.PRO else 99.0,
        price_currency="USD",
        billing_cycle=payload.billing_cycle,
        started_at=datetime.now(timezone.utc),
        expires_at=datetime.now(timezone.utc) + timedelta(days=30),
        status="active",
    )
    db.add(sub)
    agent.tier = payload.tier
    agent.subscription_expires_at = sub.expires_at

    await db.commit()
    await db.refresh(sub)
    return sub

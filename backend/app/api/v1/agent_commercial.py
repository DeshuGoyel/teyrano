"""Agent commercial routes: mandates, co-broking, and paid tier subscriptions."""

from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event, require_ws_editor
from app.models.agent_profile import (
    AgentProfile,
    AgentSubscription,
    AgentTier,
    CoBrokeAgreement,
    Mandate,
    MandateStatus,
)
from app.models.models import Membership, User
from app.models.property import Listing, Property
from app.schemas.property_os import (
    AgentSubscriptionCreate,
    AgentSubscriptionResponse,
    CoBrokeCreate,
    CoBrokeResponse,
    MandateCreate,
    MandateResponse,
)
from app.services import agent_economy
from app.services import wallet as wallet_service

router = APIRouter()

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
# Mandates — must describe a real property and a real owner
# ============================================================================

@router.post("/mandates", response_model=MandateResponse, status_code=status.HTTP_201_CREATED)
async def create_mandate(
    payload: MandateCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Grant an exclusive or open selling mandate on a property to an agent.

    Only the property's owner can grant it: a brokerage cannot record a mandate
    over somebody else's home, and the seller recorded on the mandate is always
    the owner of record.
    """
    prop = (await db.execute(
        select(Property).where(Property.id == payload.property_id)
    )).scalar_one_or_none()
    if not prop:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Property not found")
    if prop.owner_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the property owner can grant a mandate on it",
        )

    agent = await _profile_or_404(db, payload.agent_id)
    if not agent.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="That agent profile is not active")
    if payload.seller_id and payload.seller_id != prop.owner_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The mandate seller must be the property's owner",
        )

    valid_from = _aware(payload.valid_from) or _now()
    valid_until = _aware(payload.valid_until)
    if valid_until <= valid_from:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="valid_until must be after valid_from",
        )
    if valid_until <= _now():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A mandate cannot expire before it starts; valid_until must be in the future",
        )

    if payload.commission_pct is not None and payload.commission_fixed is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Commission must be either a percentage or a fixed amount, not both",
        )

    conflict = await agent_economy.find_active_mandate_conflict(db, prop.id, payload.mandate_type)
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This property already has an active exclusive mandate; revoke it before granting another",
        )

    mandate = Mandate(
        agent_id=agent.id,
        property_id=prop.id,
        seller_id=prop.owner_id,
        mandate_type=payload.mandate_type,
        status=MandateStatus.ACTIVE,
        commission_pct=payload.commission_pct,
        commission_fixed=payload.commission_fixed,
        commission_currency=payload.commission_currency,
        valid_from=valid_from,
        valid_until=valid_until,
        co_broke_allowed=payload.co_broke_allowed,
        co_broke_split_pct=payload.co_broke_split_pct if payload.co_broke_split_pct is not None else 50.0,
        terms=payload.terms,
    )
    db.add(mandate)
    await log_audit_event(
        db, current_user.id, "mandate.create", "property",
        {"property_id": prop.id, "agent_id": agent.id, "mandate_type": payload.mandate_type},
    )
    await db.commit()
    await db.refresh(mandate)
    return mandate


@router.get("/mandates/me", response_model=List[MandateResponse])
async def list_my_mandates(
    status_filter: Optional[MandateStatus] = Query(None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mandates granted to the caller's own brokerage — never another agent's
    pipeline."""
    agent = await _my_profile(db, current_user)
    stmt = select(Mandate).where(Mandate.agent_id == agent.id).order_by(Mandate.created_at.desc())
    if status_filter:
        stmt = stmt.where(Mandate.status == status_filter)
    return (await db.execute(stmt)).scalars().all()


@router.get("/mandates/granted", response_model=List[MandateResponse])
async def list_granted_mandates(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Mandates the caller has granted as a property seller."""
    stmt = select(Mandate).where(Mandate.seller_id == current_user.id).order_by(Mandate.created_at.desc())
    return (await db.execute(stmt)).scalars().all()


@router.post("/mandates/{mandate_id}/revoke", response_model=MandateResponse)
async def revoke_mandate(
    mandate_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """End a mandate. The granting seller or the engaged agent — and nobody else."""
    mandate = (await db.execute(
        select(Mandate).where(Mandate.id == mandate_id)
    )).scalar_one_or_none()
    if not mandate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Mandate not found")

    agent = (await db.execute(
        select(AgentProfile).where(AgentProfile.id == mandate.agent_id)
    )).scalar_one_or_none()
    if current_user.id not in (mandate.seller_id, agent.user_id if agent else None):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the seller who granted this mandate or its agent can revoke it",
        )
    if mandate.status == MandateStatus.REVOKED:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Mandate is already revoked")

    mandate.status = MandateStatus.REVOKED
    await log_audit_event(
        db, current_user.id, "mandate.revoke", "mandate",
        {"mandate_id": mandate.id, "property_id": mandate.property_id},
    )
    await db.commit()
    await db.refresh(mandate)
    return mandate


# ============================================================================
# Co-Broking Network — a split is proposed by one side and accepted by the other
# ============================================================================

async def _cobroke_or_404(db: AsyncSession, cobroke_id: str) -> CoBrokeAgreement:
    agreement = (await db.execute(
        select(CoBrokeAgreement).where(CoBrokeAgreement.id == cobroke_id)
    )).scalar_one_or_none()
    if not agreement:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Co-broke agreement not found")
    return agreement


@router.post("/co-broke", response_model=CoBrokeResponse, status_code=status.HTTP_201_CREATED)
async def create_co_broke_agreement(
    payload: CoBrokeCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Lead Pass System: propose a commission split between listing and selling agents."""
    agent = await _my_profile(db, current_user)

    listing = (await db.execute(
        select(Listing).where(Listing.id == payload.listing_id)
    )).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    if listing.agent_id != agent.user_id and listing.seller_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing's seller or its managing agent can propose a co-broke",
        )

    co_broker = await _profile_or_404(db, payload.co_broker_agent_id)
    if co_broker.id == agent.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An agent cannot co-broke with themselves",
        )
    if not co_broker.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="That co-broker profile is not active",
        )

    # The seller's mandate outranks the agents' arrangement: a split cannot be
    # negotiated around a seller who withheld co-broking consent.
    mandate = (await db.execute(
        select(Mandate).where(
            Mandate.property_id == listing.property_id,
            Mandate.status == MandateStatus.ACTIVE,
        ).order_by(Mandate.created_at.desc()).limit(1)
    )).scalar_one_or_none()
    if mandate and not mandate.co_broke_allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The active mandate for this property does not allow co-broking",
        )

    open_dup = (await db.execute(
        select(CoBrokeAgreement.id).where(
            CoBrokeAgreement.listing_id == listing.id,
            CoBrokeAgreement.co_broker_id == co_broker.id,
            CoBrokeAgreement.status.in_(OPEN_CO_BROKE_STATES),
        ).limit(1)
    )).scalar_one_or_none()
    if open_dup:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An open co-broke proposal already exists with that co-broker for this listing",
        )

    agreement = CoBrokeAgreement(
        listing_id=listing.id,
        listing_agent_id=agent.id,
        co_broker_id=co_broker.id,
        lead_id=payload.lead_id,
        # Complementary halves: whatever the listing side keeps, the other side
        # is booked at the remainder, so the split always totals 100%.
        split_listing_agent_pct=payload.split_pct,
        split_co_broker_pct=round(100.0 - payload.split_pct, 2),
        status="proposed",
        notes=payload.notes,
    )
    db.add(agreement)
    await log_audit_event(
        db, current_user.id, "cobroke.propose", "listing",
        {"listing_id": listing.id, "co_broker_id": co_broker.id, "split_pct": payload.split_pct},
    )
    await db.commit()
    await db.refresh(agreement)
    return agreement


@router.get("/co-broke/me", response_model=List[CoBrokeResponse])
async def list_my_co_brokes(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Agreements where the caller is either side of the split."""
    agent = await _my_profile(db, current_user)
    stmt = select(CoBrokeAgreement).where(
        or_(CoBrokeAgreement.listing_agent_id == agent.id, CoBrokeAgreement.co_broker_id == agent.id)
    ).order_by(CoBrokeAgreement.created_at.desc())
    return (await db.execute(stmt)).scalars().all()


@router.post("/co-broke/{cobroke_id}/accept", response_model=CoBrokeResponse)
async def accept_co_broke_agreement(
    cobroke_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """The co-broker accepts the proposed split. Only they can — a split agreed
    by one side alone is not an agreement."""
    agreement = await _cobroke_or_404(db, cobroke_id)
    me = await _my_profile(db, current_user)
    if agreement.co_broker_id != me.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the named co-broker can accept this agreement",
        )
    if agreement.status != "proposed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Co-broke is already {agreement.status}",
        )

    agreement.status = "accepted"
    agreement.agreed_at = _now()
    await log_audit_event(
        db, current_user.id, "cobroke.accept", "co_broke_agreement",
        {"cobroke_id": agreement.id, "listing_id": agreement.listing_id},
    )
    await db.commit()
    await db.refresh(agreement)
    return agreement


@router.post("/co-broke/{cobroke_id}/withdraw", response_model=CoBrokeResponse)
async def withdraw_co_broke_agreement(
    cobroke_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """The listing agent withdraws an unanswered proposal."""
    agreement = await _cobroke_or_404(db, cobroke_id)
    me = await _my_profile(db, current_user)
    if agreement.listing_agent_id != me.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the listing agent who proposed this can withdraw it",
        )
    if agreement.status != "proposed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Co-broke is already {agreement.status}",
        )

    agreement.status = "cancelled"
    await db.commit()
    await db.refresh(agreement)
    return agreement


# ============================================================================
# Subscriptions — paid tiers are bought with workspace credits
# ============================================================================

# Merchandising copy for each tier. Prices are never repeated here — they are
# read from the service, so the catalog a client browses cannot disagree with
# the amount the charge path debits.
TIER_CATALOG = {
    AgentTier.FREE: ("Community Agent", [
        "Unlimited free listings", "Basic CRM leads", "Standard profile", "Deal Room basic",
    ]),
    AgentTier.PRO: ("Pro Broker OS", [
        "AI Video generator", "Lead Pass co-broking", "AI Lead scoring",
        "WhatsApp CRM sync", "Property Passport priority",
    ]),
    AgentTier.ELITE: ("Elite Brokerage", [
        "Dedicated Concierge", "Featured algorithmic placement",
        "Multi-agent team routing", "Unlimited AI valuation reports",
    ]),
    AgentTier.ENTERPRISE: ("Enterprise Brokerage", [
        "Team seats & roles", "API access", "Custom country packs", "SLA support",
    ]),
}


@router.get("/subscriptions/plans")
async def get_subscription_plans():
    """Agent operating-system tiers, priced in the same promotion credits the
    wallet holds and the charge path applies (advertised price == charged price).

    A credit is the platform's non-custodial unit, not a currency: no card is
    captured anywhere on this surface.
    """
    price_book = {row["tier"]: row for row in agent_economy.published_price_book()}
    plans = []
    for tier in (AgentTier.FREE, AgentTier.PRO, AgentTier.ELITE, AgentTier.ENTERPRISE):
        name, features = TIER_CATALOG[tier]
        priced = price_book.get(tier.value)
        plans.append({
            "tier": tier.value,
            "name": name,
            "billing_unit": "promotion_credits",
            "credits_per_month": priced["credits_per_month"] if priced else 0,
            "credits_by_cycle": priced["credits_by_cycle"] if priced else {c: 0 for c in agent_economy.CYCLE_MONTHS},
            "purchasable": priced is not None,
            "features": features,
        })
    return plans


@router.post("/subscriptions", response_model=AgentSubscriptionResponse, status_code=status.HTTP_201_CREATED)
async def create_subscription(
    payload: AgentSubscriptionCreate,
    current_user: User = Depends(get_current_user),
    membership: Membership = Depends(require_ws_editor),
    db: AsyncSession = Depends(get_db),
):
    """Buy an agent tier with workspace credits.

    The debit and the tier upgrade commit together: no charge, no upgrade. The
    free tier is not for sale (it is the state a new profile starts in), and a
    fresh purchase supersedes the caller's previous active subscription rather
    than stacking two paid periods.
    """
    agent = await _my_profile(db, current_user)

    if payload.tier not in agent_economy.PAID_TIERS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The free tier needs no purchase; choose pro, elite or enterprise",
        )
    try:
        cost = agent_economy.price_credits(payload.tier, payload.billing_cycle)
        days = agent_economy.cycle_days(payload.billing_cycle)
    except agent_economy.UnknownPlan as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    try:
        txn = await wallet_service.debit(
            db,
            workspace_id=membership.workspace_id,
            amount=cost,
            reason=f"agent_subscription:{payload.tier.value}:{payload.billing_cycle}",
            user_id=current_user.id,
            reference_type="agent_profile",
            reference_id=agent.id,
            meta={"mode": "credits", "tier": payload.tier.value, "cycle": payload.billing_cycle},
        )
    except wallet_service.InsufficientCredits as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"{exc} Top up the workspace wallet before upgrading.",
        )

    superseded = (await db.execute(
        select(AgentSubscription).where(
            AgentSubscription.agent_id == agent.id,
            AgentSubscription.status == "active",
        )
    )).scalars().all()
    for old in superseded:
        old.status = "cancelled"
        old.auto_renew = False

    sub = AgentSubscription(
        agent_id=agent.id,
        tier=payload.tier,
        price_amount=float(cost),
        price_currency="CREDITS",
        billing_cycle=payload.billing_cycle,
        started_at=_now(),
        expires_at=_now() + timedelta(days=days),
        auto_renew=payload.auto_renew,
        payment_reference=txn.id,
        status="active",
        features_json={"superseded": [s.id for s in superseded] or None},
    )
    db.add(sub)
    agent.tier = payload.tier
    agent.subscription_expires_at = sub.expires_at

    await log_audit_event(
        db, current_user.id, "agent_subscription.purchase", "agent_profile",
        {"agent_id": agent.id, "tier": payload.tier.value, "credits": cost, "txn_id": txn.id},
    )
    await db.commit()
    await db.refresh(sub)
    return sub


@router.get("/subscriptions/me")
async def get_my_subscription(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Current tier, the active subscription behind it, and the purchase history."""
    agent = await _my_profile(db, current_user)
    subs = (await db.execute(
        select(AgentSubscription)
        .where(AgentSubscription.agent_id == agent.id)
        .order_by(AgentSubscription.created_at.desc())
    )).scalars().all()
    active = next(
        (s for s in subs if s.status == "active" and _aware(s.expires_at) and _aware(s.expires_at) > _now()),
        None,
    )
    return {
        "agent_id": agent.id,
        "tier": agent.tier.value,
        "subscription_expires_at": agent.subscription_expires_at,
        "active_subscription": AgentSubscriptionResponse.model_validate(active) if active else None,
        "history": [AgentSubscriptionResponse.model_validate(s) for s in subs],
    }


@router.post("/subscriptions/{subscription_id}/cancel", response_model=AgentSubscriptionResponse)
async def cancel_subscription(
    subscription_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Stop renewing a tier the caller actually owns. The paid period runs to its
    expiry; the profile tier drops back to free because the entitlement ends."""
    sub = (await db.execute(
        select(AgentSubscription).where(AgentSubscription.id == subscription_id)
    )).scalar_one_or_none()
    if not sub:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscription not found")

    agent = await _my_profile(db, current_user)
    if sub.agent_id != agent.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This subscription belongs to another agent",
        )
    if sub.status == "cancelled":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Subscription is already cancelled")

    sub.status = "cancelled"
    sub.auto_renew = False
    if agent.tier == sub.tier:
        agent.tier = AgentTier.FREE
        agent.subscription_expires_at = None
    await log_audit_event(
        db, current_user.id, "agent_subscription.cancel", "agent_subscription",
        {"subscription_id": sub.id, "agent_id": agent.id},
    )
    await db.commit()
    await db.refresh(sub)
    return sub

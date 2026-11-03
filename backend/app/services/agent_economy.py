"""Reputation and subscription integrity rules for the agent economy.

Two invariants the marketplace depends on, kept here so they have one home:

* **A rating is derived, never incremented.** The storefront score is always
  recomputed by aggregating the ``agent_reviews`` rows that actually exist, so
  it cannot drift, cannot double-count, and cannot be walked to any value a
  determined reviewer wants by repeated writes.
* **A paid tier is bought, not asserted.** Tier pricing lives here in
  *promotion credits* (the same neutral, non-custodied unit as the wallet
  ledger), and the charge is committed in the same transaction as the profile
  upgrade — a failed debit can never leave a free upgrade behind.
"""

from typing import Optional, Set, Tuple

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.agent_profile import (
    AgentProfile,
    AgentReview,
    AgentTier,
    Mandate,
    MandateStatus,
)
from app.models.deal import DealParticipant, DealRoom, DealStage
from app.models.property import Listing

# Price list in promotion credits per month of service. 1 credit is the same
# neutral unit a promotion-day costs (see app.services.wallet), so an agent's
# wallet funds both placements and tooling.
TIER_CREDITS_PER_MONTH = {
    AgentTier.PRO: 29,
    AgentTier.ELITE: 99,
    AgentTier.ENTERPRISE: 299,
}

CYCLE_MONTHS = {"monthly": 1, "quarterly": 3, "annual": 12}

PAID_TIERS = tuple(TIER_CREDITS_PER_MONTH)


class UnknownPlan(Exception):
    """Raised when a requested tier/cycle combination has no published price."""


def cycle_days(billing_cycle: str) -> int:
    """Length of the billing period we materialize as ``expires_at``."""
    months = CYCLE_MONTHS.get(billing_cycle)
    if months is None:
        raise UnknownPlan(f"Unsupported billing cycle: {billing_cycle}")
    return months * 30


def price_credits(tier: AgentTier, billing_cycle: str) -> int:
    """Total credits charged for one full billing period of ``tier``."""
    per_month = TIER_CREDITS_PER_MONTH.get(tier)
    if per_month is None:
        raise UnknownPlan(
            f"No paid plan for tier '{getattr(tier, 'value', tier)}'. "
            f"Paid tiers: {', '.join(t.value for t in PAID_TIERS)}."
        )
    return per_month * cycle_days(billing_cycle) // 30


def published_price_book() -> list:
    """The price book the API advertises — derived from the constants above, so
    the catalog a client reads can never disagree with what a charge applies."""
    return [
        {
            "tier": tier.value,
            "credits_per_month": per_month,
            "credits_by_cycle": {
                cycle: price_credits(tier, cycle) for cycle in CYCLE_MONTHS
            },
        }
        for tier, per_month in TIER_CREDITS_PER_MONTH.items()
    ]


async def recompute_rating(db: AsyncSession, agent_id: str) -> Tuple[float, int]:
    """Rewrite ``AgentProfile.rating``/``review_count`` from the review rows.

    Aggregate (not incremental) on purpose: the stored number is always exactly
    what the reviews say, so no write path can desynchronize it.
    """
    row = (await db.execute(
        select(func.avg(AgentReview.rating), func.count(AgentReview.id))
        .where(AgentReview.agent_id == agent_id)
    )).one()
    average, count = row[0], int(row[1] or 0)
    rating = round(float(average), 2) if average is not None else 0.0

    agent = (await db.execute(
        select(AgentProfile).where(AgentProfile.id == agent_id)
    )).scalar_one_or_none()
    if agent is not None:
        agent.rating = rating
        agent.review_count = count
    return rating, count


async def verified_review_count(db: AsyncSession, agent_id: str) -> int:
    """How many of an agent's reviews are backed by a real closed deal."""
    return int((await db.execute(
        select(func.count(AgentReview.id)).where(
            AgentReview.agent_id == agent_id,
            AgentReview.is_verified_deal.is_(True),
        )
    )).scalar() or 0)


async def find_active_mandate_conflict(
    db: AsyncSession, property_id: str, mandate_type: str
) -> Optional[str]:
    """Return the id of an ACTIVE exclusive mandate on ``property_id``, if any.

    Exclusivity is the whole point of an exclusive mandate, so a second one on
    the same property is a contradiction the seller cannot lawfully grant twice
    — and a listing agent cannot record unilaterally.
    """
    if mandate_type != "exclusive":
        return None
    existing = (await db.execute(
        select(Mandate.id).where(
            Mandate.property_id == property_id,
            Mandate.mandate_type == "exclusive",
            Mandate.status == MandateStatus.ACTIVE,
        ).limit(1)
    )).scalar_one_or_none()
    return existing


# Roles that mark a deal-room participant as a brokerage principal on the deal
# (as opposed to a lawyer, banker, inspector, etc., who is not credited).
_AGENT_PARTICIPANT_ROLES = ("buyer_agent", "seller_agent")


async def recompute_deals_closed(db: AsyncSession, agent_user_id: str) -> int:
    """Rewrite ``AgentProfile.deals_closed`` from the deal rooms this person
    actually worked on that reached COMPLETED.

    Derived and aggregate on purpose — the same rule as ``recompute_rating``: the
    stored number is always exactly the count of completed rooms, so a storefront's
    "closed deals" figure cannot be inflated without a real closed deal behind it.
    Someone is credited with a room when they managed its listing, or were an
    active buyer/seller-side agent on the deal.
    """
    managed = select(Listing.id).where(Listing.agent_id == agent_user_id)
    co_working = select(DealParticipant.deal_room_id).where(
        DealParticipant.user_id == agent_user_id,
        DealParticipant.is_active.is_(True),
        DealParticipant.role.in_(_AGENT_PARTICIPANT_ROLES),
    )
    closed = int((await db.execute(
        select(func.count(func.distinct(DealRoom.id))).where(
            DealRoom.current_stage == DealStage.COMPLETED,
            or_(DealRoom.listing_id.in_(managed), DealRoom.id.in_(co_working)),
        )
    )).scalar() or 0)

    profile = (await db.execute(
        select(AgentProfile).where(AgentProfile.user_id == agent_user_id)
    )).scalar_one_or_none()
    if profile is not None:
        profile.deals_closed = closed
    return closed


async def agent_user_ids_for_room(db: AsyncSession, room: DealRoom) -> Set[str]:
    """The brokerage principals credited with a deal room: whoever managed its
    listing, plus any active buyer/seller-side agent participating in the room."""
    ids: Set[str] = set()
    listing = (await db.execute(
        select(Listing).where(Listing.id == room.listing_id)
    )).scalar_one_or_none()
    if listing and listing.agent_id:
        ids.add(listing.agent_id)
    participants = (await db.execute(
        select(DealParticipant).where(
            DealParticipant.deal_room_id == room.id,
            DealParticipant.is_active.is_(True),
            DealParticipant.role.in_(_AGENT_PARTICIPANT_ROLES),
        )
    )).scalars().all()
    ids.update(p.user_id for p in participants)
    return ids

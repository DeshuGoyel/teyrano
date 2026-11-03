"""An agent's ``deals_closed`` must be derived from real completed deals.

ai-honesty invariant 12 ("a default value is not a measurement") + rule #1 of the
agent economy (reputation is derived, never asserted). ``AgentProfile.deals_closed``
was a non-null column that nothing ever wrote, yet ``GET /agents/{id}`` published it
as a track-record number and ``GET /agents/search`` ordered by it and advertised
"auditable closing performance". A completed deal room is a real closure, so the
count is now recomputed (aggregate, like the rating) from the completed rooms the
agent actually worked on.

The falsifier: complete a deal for an agent and read the storefront. Before the fix
it is 0 for someone who genuinely closed a deal; the two other tests pin that a
deal short of COMPLETED is not counted, and that the number is a true count rather
than a per-completion increment.
"""
import pytest

from app.core.security import create_access_token
from app.models.agent_profile import AgentProfile, AgentTier
from app.models.deal import DealRoom, DealStage, Offer, OfferStatus
from app.models.models import User
from app.models.property import Listing, ListingStatus, ListingType, Property, PropertyType

pytestmark = pytest.mark.asyncio

DEALS = "/api/v1/deals"
AGENTS = "/api/v1/agents"

# Linear happy-path after OFFER_SUBMITTED (mirrors _LINEAR_STAGES in the API).
_AFTER_OFFER = [
    "earnest_money", "legal_verification", "loan_processing",
    "registration", "possession", "completed",
]


async def _seed_agent(tag):
    from tests.conftest import TestSessionLocal

    async with TestSessionLocal() as s:
        agent = User(email=f"agent-{tag}@x.io", name=f"Agent {tag}", password_hash="x")
        s.add(agent)
        await s.flush()
        prof = AgentProfile(
            user_id=agent.id, display_name=f"Broker {tag}", tier=AgentTier.FREE,
            service_areas=["Pune"], specializations=["residential"], languages=["English"],
        )
        s.add(prof)
        await s.commit()
        return agent.id, prof.id


async def _seed_room(agent_user_id, tag):
    """One ACTIVE listing managed by ``agent_user_id``, with a room on an accepted
    offer sitting at OFFER_SUBMITTED. Returns (seller_header, room_id)."""
    from tests.conftest import TestSessionLocal

    async with TestSessionLocal() as s:
        owner = User(email=f"own-{tag}@x.io", name="Owner", password_hash="x")
        buyer = User(email=f"buy-{tag}@x.io", name="Buyer", password_hash="x")
        s.add_all([owner, buyer])
        await s.flush()
        prop = Property(
            owner_id=owner.id, title=f"Home {tag}", city="Pune", country_code="IN",
            property_type=PropertyType.APARTMENT, bedrooms=2,
        )
        s.add(prop)
        await s.flush()
        listing = Listing(
            property_id=prop.id, seller_id=owner.id, agent_id=agent_user_id,
            listing_type=ListingType.SALE, asking_price=100000, currency="USD",
            status=ListingStatus.ACTIVE,
        )
        s.add(listing)
        await s.flush()
        offer = Offer(
            listing_id=listing.id, buyer_id=buyer.id, offer_amount=95000,
            currency="USD", status=OfferStatus.ACCEPTED,
        )
        s.add(offer)
        await s.flush()
        room = DealRoom(
            listing_id=listing.id, offer_id=offer.id, buyer_id=buyer.id,
            seller_id=owner.id, current_stage=DealStage.OFFER_SUBMITTED,
            agreed_price=95000, currency="USD",
        )
        s.add(room)
        await s.commit()
        hdr = {"Authorization": f"Bearer {create_access_token(owner.id)}"}
        return hdr, room.id


async def _advance(client, hdr, room_id, upto):
    for stage in _AFTER_OFFER[: _AFTER_OFFER.index(upto) + 1]:
        res = await client.put(f"{DEALS}/rooms/{room_id}/stage", headers=hdr, params={"stage": stage})
        assert res.status_code == 200, res.text


async def _closed_count(client, profile_id):
    res = await client.get(f"{AGENTS}/{profile_id}")
    assert res.status_code == 200, res.text
    return res.json()["deals_closed"]


async def test_a_completed_deal_counts_on_the_agents_storefront(async_client):
    agent_user_id, profile_id = await _seed_agent("one")
    hdr, room_id = await _seed_room(agent_user_id, "one")

    await _advance(async_client, hdr, room_id, "completed")
    # The closure is real, so the storefront number must stop being a permanent 0.
    assert await _closed_count(async_client, profile_id) == 1


async def test_a_deal_short_of_completed_is_not_counted(async_client):
    agent_user_id, profile_id = await _seed_agent("notyet")
    hdr, room_id = await _seed_room(agent_user_id, "notyet")

    await _advance(async_client, hdr, room_id, "possession")  # one step before COMPLETED
    # A deal that has not closed is not a closure — no over-claiming a completed deal.
    assert await _closed_count(async_client, profile_id) == 0


async def test_closed_count_is_a_true_count_not_a_increment(async_client):
    agent_user_id, profile_id = await _seed_agent("multi")
    hdr_a, room_a = await _seed_room(agent_user_id, "multi-a")
    hdr_b, room_b = await _seed_room(agent_user_id, "multi-b")

    await _advance(async_client, hdr_a, room_a, "completed")
    await _advance(async_client, hdr_b, room_b, "completed")
    # Recomputed from the rows, so two distinct completed rooms read as 2 — not the
    # result of an increment that could drift if the same room completed twice.
    assert await _closed_count(async_client, profile_id) == 2

"""Seed a coherent end-to-end WORKFLOW into the LOCAL dev database.

`seed_dev_listings.py` already puts ACTIVE homes on the ledger so the public
read path has data. This script layers the *transaction* journey on top of one of
those homes, so a person logging into the dev console can actually walk the whole
product: an agent storefront, a CRM lead, an accepted offer, a deal room mid
legal-verification with milestones and a message thread, an accepted co-broke
split, and a review that drives the agent's derived rating.

Why it is separate from `seed_dev_listings.py`: that script is deliberately only
inventory (it invents no badges); this one is deliberately only workflow. Keeping
them apart means neither quietly depends on the other's side effects.

What it is NOT:

- Not a demo/fixture generator for a public build. It refuses to run in
  production, exactly like the other two seeds. The deal room, lead and messages
  are party-scoped, so they are visible only to the seeded accounts and never on
  the public map or catalogue.
- Not a claim that escrow, payments or registry checks happened. The deal room
  sits at legal-verification with the earnest money left `pending` and no escrow
  partner: those integrations are not live, and a fixture must not pretend they
  ran. Every buyer/agent-facing text field carries a `[dev-fixture]` marker so a
  reviewer can always tell a seeded row from a real one.
- Not committed data. `backend/teyrano_dev.db` is git-ignored, so these rows never
  reach a build, snapshot or sitemap.

It is idempotent: it keys off the seeded agent account and skips if already run.

Usage (from `backend/`), after the demo seed and dev listings exist:
    .\\venv\\Scripts\\python.exe seed_dev_workflow.py
"""

import asyncio
import logging
import os
import sys
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import select

from app.core.config import settings
from app.core.database import AsyncSessionLocal, detect_schema_drift, describe_schema_drift, engine
from app.core.security import get_password_hash
from app.models.models import User, Workspace, Membership, RoleEnum, AuditLog
from app.models.property import Listing, Property, PropertyType
from app.models.crm import Contact, Pipeline, PipelineStage, Lead, LeadSource, LeadStatus, PipelineType
from app.models.deal import (
    DealStage,
    DealRoom,
    DealParticipant,
    DealMilestone,
    MilestoneStatus,
    DealMessage,
    Offer,
    OfferStatus,
)
from app.models.agent_profile import (
    AgentProfile,
    AgentTier,
    CoBrokeAgreement,
    AgentReview,
)
from app.services import agent_economy

OWNER_EMAIL = "owner@teyrano.example"          # the dev seller (owns the seeded homes)
AGENT_EMAIL = "agent@teyrano.example"          # listing agent, Pro tier
COBROKER_EMAIL = "cobroker@teyrano.example"    # second agent for the co-broke split
BUYER_EMAIL = "buyer@teyrano.example"          # the NRI buyer
DUBAI_KEY = "dev-dubai-1"                      # the home the journey runs on
DEMO_TAG = "[dev-fixture]"


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def _user(session, email: str, name: str) -> User:
    return User(email=email, name=name, password_hash=get_password_hash("Password123!"))


async def run() -> None:
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)

    env = (settings.ENVIRONMENT or "").lower()
    if env in ("production", "prod"):
        raise RuntimeError(
            "Refusing to seed the dev workflow into production: these rows are an "
            "invented transaction journey, not real deals, and would populate the "
            "agent CRM, deal rooms and storefront ratings with fabricated activity."
        )

    drift = await detect_schema_drift(engine)
    if drift:
        raise RuntimeError(
            "Refusing to seed a database whose schema is behind the code - missing "
            f"columns [{describe_schema_drift(drift)}]. Run `alembic upgrade head` first."
        )

    async with AsyncSessionLocal() as session:
        owner = (await session.execute(select(User).where(User.email == OWNER_EMAIL))).scalar_one_or_none()
        if owner is None:
            raise RuntimeError(
                f"No {OWNER_EMAIL} account. Run the demo seed (`python -m app.seeds.seed_data`) "
                "and `seed_dev_listings.py` first, then rerun this."
            )

        # Idempotency: if the seeded agent already exists, the journey is in place.
        already = (await session.execute(select(User).where(User.email == AGENT_EMAIL))).scalar_one_or_none()
        if already is not None:
            print("Workflow already seeded (agent account exists). Skipping.")
            return

        # The home this journey runs on.
        prop = (
            await session.execute(select(Property).where(Property.description.like(f"%{DUBAI_KEY}%")))
        ).scalars().first()
        if prop is None:
            raise RuntimeError(
                f"No dev listing tagged '{DUBAI_KEY}'. Run seed_dev_listings.py first."
            )
        listing = (
            await session.execute(select(Listing).where(Listing.property_id == prop.id))
        ).scalars().first()

        # --- parties ---
        agent_user = await _user(session, AGENT_EMAIL, "Priya Nair (Founding Agent)")
        cobroker_user = await _user(session, COBROKER_EMAIL, "Omar Haddad (Co-broker)")
        buyer_user = await _user(session, BUYER_EMAIL, "Rohan (NRI Buyer, London)")
        session.add_all([agent_user, cobroker_user, buyer_user])
        await session.flush()

        # The agent runs their own workspace: the CRM lead must live where the
        # agent, not the seller, can see it. Give buyer and co-broker their own
        # personal workspaces too so saved homes / collections / desk queries work.
        agent_ws = Workspace(name=f"{DEMO_TAG} Priya's Brokerage", owner_id=agent_user.id, plan="pro")
        cobroker_ws = Workspace(name=f"{DEMO_TAG} Omar's Brokerage", owner_id=cobroker_user.id, plan="free")
        buyer_ws = Workspace(name=f"{DEMO_TAG} Rohan's Workspace", owner_id=buyer_user.id, plan="free")
        session.add_all([agent_ws, cobroker_ws, buyer_ws])
        await session.flush()
        session.add_all([
            Membership(workspace_id=agent_ws.id, user_id=agent_user.id, role=RoleEnum.OWNER),
            Membership(workspace_id=cobroker_ws.id, user_id=cobroker_user.id, role=RoleEnum.OWNER),
            Membership(workspace_id=buyer_ws.id, user_id=buyer_user.id, role=RoleEnum.OWNER),
        ])
        await session.flush()

        agent_profile = AgentProfile(
            user_id=agent_user.id,
            display_name="Priya Nair",
            bio=f"{DEMO_TAG} Seeded founding-agent storefront - not a licensed broker.",
            license_country="AE",
            specializations=["residential", "luxury"],
            service_areas=["Dubai", "Dubai Marina"],
            languages=["English", "Hindi"],
            experience_years=7,
            deals_closed=41,
            tier=AgentTier.PRO,
            subscription_expires_at=_now() + timedelta(days=30),
        )
        cobroker_profile = AgentProfile(
            user_id=cobroker_user.id,
            display_name="Omar Haddad",
            bio=f"{DEMO_TAG} Seeded co-broker profile - not a licensed broker.",
            license_country="AE",
            specializations=["residential"],
            service_areas=["Dubai"],
            languages=["English", "Arabic"],
            experience_years=4,
            deals_closed=12,
            tier=AgentTier.FREE,
        )
        session.add_all([agent_profile, cobroker_profile])
        await session.flush()

        # --- CRM: contact + pipeline + lead on the Dubai home ---
        pipeline = Pipeline(workspace_id=agent_ws.id, name="Buyers", pipeline_type=PipelineType.BUYING, is_default=True)
        session.add(pipeline)
        await session.flush()
        stage_new = PipelineStage(pipeline_id=pipeline.id, name="New", sort_order=0)
        stage_visit = PipelineStage(pipeline_id=pipeline.id, name="Site visit", sort_order=1)
        session.add_all([stage_new, stage_visit])
        await session.flush()

        contact = Contact(
            workspace_id=agent_ws.id, owner_id=agent_user.id,
            first_name="Rohan", last_name="Mehta", email=BUYER_EMAIL,
            contact_type="buyer", country_code="GB", city="Dubai",
            tags=[DEMO_TAG],
        )
        session.add(contact)
        await session.flush()

        lead = Lead(
            workspace_id=agent_ws.id, contact_id=contact.id,
            listing_id=listing.id, property_id=prop.id,
            pipeline_id=pipeline.id, stage_id=stage_visit.id,
            assigned_to=agent_user.id,
            source=LeadSource.PLATFORM, status=LeadStatus.SITE_VISIT_DONE,
            budget_max=2_600_000, budget_currency="AED",
            preferred_property_type=PropertyType.APARTMENT, preferred_bedrooms=2,
            preferred_locations=["Dubai Marina"],
            requirements_text=f"{DEMO_TAG} Seeded lead: 2-bed Marina apartment, sea view, ready to move.",
        )
        session.add(lead)
        await session.flush()

        # --- offer accepted -> deal room at legal verification ---
        offer = Offer(
            listing_id=listing.id, buyer_id=buyer_user.id, agent_id=agent_user.id,
            offer_amount=listing.asking_price, currency=listing.currency,
            conditions=["Title checks clean", "Lawyer approves documents"],
            financing_type="mixed", mortgage_pre_approval=True,
            status=OfferStatus.ACCEPTED, responded_at=_now(),
        )
        session.add(offer)
        await session.flush()

        room = DealRoom(
            listing_id=listing.id, offer_id=offer.id,
            buyer_id=buyer_user.id, seller_id=owner.id,
            current_stage=DealStage.LEGAL_VERIFICATION,
            agreed_price=offer.offer_amount, currency=offer.currency,
            earnest_money_status="pending",   # escrow partner is not live: nothing was funded
            notes=f"{DEMO_TAG} Seeded deal room. Escrow/payments/registry are NOT wired.",
        )
        session.add(room)
        await session.flush()

        session.add_all([
            DealParticipant(deal_room_id=room.id, user_id=buyer_user.id, role="buyer"),
            DealParticipant(deal_room_id=room.id, user_id=owner.id, role="seller"),
            DealParticipant(deal_room_id=room.id, user_id=agent_user.id, role="seller_agent"),
        ])

        session.add_all([
            DealMilestone(deal_room_id=room.id, title="Offer accepted", stage=DealStage.OFFER_SUBMITTED,
                          status=MilestoneStatus.COMPLETED, completed_at=_now(), sort_order=0),
            DealMilestone(deal_room_id=room.id, title="Title & encumbrance verification",
                          stage=DealStage.LEGAL_VERIFICATION, status=MilestoneStatus.IN_PROGRESS, sort_order=1),
            DealMilestone(deal_room_id=room.id, title="Registration at sub-registrar",
                          stage=DealStage.REGISTRATION, status=MilestoneStatus.PENDING, sort_order=2),
        ])

        session.add_all([
            DealMessage(deal_room_id=room.id, sender_id=buyer_user.id,
                        content=f"{DEMO_TAG} Buyer: what is left on the legal verification?",
                        message_type="text", is_ai_generated=False),
            DealMessage(deal_room_id=room.id, sender_id=agent_user.id,
                        content=f"{DEMO_TAG} Agent: encumbrance search is filed, awaiting the sub-registrar response.",
                        message_type="text", is_ai_generated=False),
        ])
        await session.flush()

        # --- co-broke: 60/40 split, accepted by the named co-broker ---
        cobroke = CoBrokeAgreement(
            listing_id=listing.id, listing_agent_id=agent_profile.id, co_broker_id=cobroker_profile.id,
            lead_id=lead.id, split_listing_agent_pct=60.0, split_co_broker_pct=40.0,
            status="accepted", agreed_at=_now(),
            notes=f"{DEMO_TAG} Seeded co-broke split.",
        )
        session.add(cobroke)

        # --- review drives the derived storefront rating ---
        review = AgentReview(
            agent_id=agent_profile.id, reviewer_id=buyer_user.id, deal_room_id=room.id,
            role_of_reviewer="buyer", rating=4.5, communication_rating=5.0,
            knowledge_rating=4.0, responsiveness_rating=4.5,
            review_text=f"{DEMO_TAG} Seeded review - not a completed transaction, so it does not certify the deal.",
            is_verified_deal=False,   # deal room is not COMPLETED: honest, a mid-deal review is unverified
        )
        session.add(review)
        await session.flush()

        # Rating is derived, not typed in: recompute it from the review rows so the
        # storefront number cannot disagree with the reviews that exist.
        await agent_economy.recompute_rating(session, agent_profile.id)

        session.add(AuditLog(
            user_id=agent_user.id, action="workspace.seed_workflow", entity="system",
            metadata_info={"status": "dev_workflow_seeded", "deal_room_id": room.id},
        ))

        await session.commit()

        print("Seeded dev workflow:")
        print(f"  agent profile:    {agent_profile.display_name} (tier={agent_profile.tier.value}, rating={agent_profile.rating})")
        print(f"  CRM lead:         {lead.id} on listing {listing.id}")
        print(f"  deal room:        {room.id} at stage {room.current_stage.value}")
        print(f"  co-broke:         {cobroke.status} 60/40 between {agent_profile.display_name} and {cobroker_profile.display_name}")
        print("  sign in as agent@teyrano.example / buyer@teyrano.example (Password123!) to walk the journey.")


if __name__ == "__main__":
    asyncio.run(run())

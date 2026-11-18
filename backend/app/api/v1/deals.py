"""Deal Room API — offers, counter-offers, and the non-custodial Deal Room.

Authorization model: a deal is *party-scoped*, not workspace-scoped — the
buyer's and seller's sides may live in different workspaces. Every offer and
room endpoint therefore verifies that the caller is one of the transaction
parties (buyer, their agent, seller, their agent, or an explicit
DealParticipant). Bystanders previously could read any room's confidential
documents and messages, accept or reject foreign offers, and advance deal
stages; all of that is now blocked server-side. The platform never holds
money: escrow fields store partner references only.
"""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event
from app.models.deal import (
    DealDocument,
    DealMessage,
    DealMilestone,
    DealEscrowMilestone,
    DealParticipant,
    DealRoom,
    DealStage,
    Offer,
    OfferStatus,
    MilestoneStatus,
    EscrowMilestoneKey,
)
from app.schemas.escrow_tracker import (
    EscrowTrackerResponse,
    EscrowMilestoneItem,
    EscrowAttestRequest,
)
from app.models.property import Listing, ListingStatus
from app.services import agent_economy
from app.services.fx import to_usd_sql
from app.schemas.property_os import (
    CounterOfferCreate,
    DealDocumentCreate,
    DealDocumentResponse,
    DealMessageCreate,
    DealMessageResponse,
    DealMilestoneUpdate,
    DealMilestoneResponse,
    DealParticipantAdd,
    DealParticipantResponse,
    DealRoomCreate,
    DealRoomDetailResponse,
    DealRoomResponse,
    ListingBidBoardResponse,
    OfferCreate,
    OfferResponse,
)
from app.models.models import User

router = APIRouter(prefix="/deals", tags=["Deal Room"])


# ---------------------------------------------------------------------------
# Party-scoped authorization helpers
# ---------------------------------------------------------------------------

async def _listing_or_404(db: AsyncSession, listing_id: str) -> Listing:
    listing = (await db.execute(
        select(Listing).where(Listing.id == listing_id)
    )).scalar_one_or_none()
    if not listing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Listing not found")
    return listing


def _offer_parties(offer: Offer, listing: Listing):
    return {offer.buyer_id, offer.agent_id, listing.seller_id, listing.agent_id} - {None}


async def _require_offer_party(offer: Offer, listing: Listing, user: User):
    if user.id not in _offer_parties(offer, listing):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a party to this offer")


async def _require_offer_responder(offer: Offer, listing: Listing, user: User):
    """Only the seller side may accept/reject/counters a buyer's offer."""
    if user.id not in {listing.seller_id, listing.agent_id} - {None}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the seller or their agent can respond to this offer",
        )


async def _room_or_404(db: AsyncSession, room_id: str) -> DealRoom:
    room = (await db.execute(select(DealRoom).where(DealRoom.id == room_id))).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal room not found")
    return room


async def _require_room_party(db: AsyncSession, room: DealRoom, user: User):
    if getattr(user, "is_admin", False) or user.id in (room.buyer_id, room.seller_id):
        return
    participant = (await db.execute(
        select(DealParticipant).where(
            DealParticipant.deal_room_id == room.id,
            DealParticipant.user_id == user.id,
            DealParticipant.is_active.is_(True),
        )
    )).scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant in this deal room")


# ---------------------------------------------------------------------------
# Stage-transition integrity
# ---------------------------------------------------------------------------

# The deal pipeline advances strictly one step at a time along this happy path.
_LINEAR_STAGES: List[DealStage] = [
    DealStage.OFFER_SUBMITTED,
    DealStage.EARNEST_MONEY,
    DealStage.LEGAL_VERIFICATION,
    DealStage.LOAN_PROCESSING,
    DealStage.REGISTRATION,
    DealStage.POSSESSION,
    DealStage.COMPLETED,
]
# Exception states (off the linear path).
_EXCEPTION_STAGES = {DealStage.DISPUTED, DealStage.CANCELLED}
# Once reached, the deal is closed and its stage can no longer change.
_TERMINAL_STAGES = {DealStage.COMPLETED, DealStage.CANCELLED}


def _assert_stage_transition(current: DealStage, target: DealStage) -> None:
    """Server-side integrity for deal progression. Previously any party could
    jump a room straight to POSSESSION/COMPLETED (or regress it, or reopen a
    closed one) with no ordering. A deal may now only:
      - advance exactly one step forward along the linear pipeline;
      - be raised to DISPUTED, or CANCELLED, from an active stage;
      - be CANCELLED from DISPUTED (reopening a dispute is a manual/admin act).
    COMPLETED/CANCELLED are terminal. 'Completed' therefore can never be asserted
    without walking the steps that earn it."""
    if current in _TERMINAL_STAGES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Deal is {current.value} and can no longer change stage",
        )
    if target == DealStage.CANCELLED:
        return  # cancellable from any non-terminal stage
    if current == DealStage.DISPUTED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A disputed deal can only be cancelled; resolve off-platform to reopen",
        )
    if target == DealStage.DISPUTED:
        return  # raise a dispute from any active linear stage
    # Linear, forward-only, single step.
    if current not in _LINEAR_STAGES or target not in _LINEAR_STAGES:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Invalid stage transition")
    idx = _LINEAR_STAGES.index(current)
    if _LINEAR_STAGES.index(target) != idx + 1:
        next_allowed = _LINEAR_STAGES[idx + 1].value if idx + 1 < len(_LINEAR_STAGES) else "none"
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot move {current.value} -> {target.value}; advance one step at a "
                f"time (next allowed stage is '{next_allowed}', or raise DISPUTED/CANCELLED)."
            ),
        )


# ============================================================================
# Offers & Counter-Offers
# ============================================================================

@router.post("/offers", response_model=OfferResponse, status_code=status.HTTP_201_CREATED)
async def submit_offer(
    payload: OfferCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Submit a formal purchase offer with subject-to contingency clauses."""
    listing = await _listing_or_404(db, payload.listing_id)
    if listing.status != ListingStatus.ACTIVE:
        raise HTTPException(status_code=404, detail="Listing not found")
    if current_user.id == listing.seller_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The listing owner cannot submit an offer on their own listing",
        )

    new_offer = Offer(
        buyer_id=current_user.id,
        status=OfferStatus.PENDING,
        **payload.model_dump(),
    )
    db.add(new_offer)
    await db.commit()
    await db.refresh(new_offer)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="offer.submit",
        entity="offer",
        metadata_info={"offer_id": new_offer.id, "amount": new_offer.offer_amount},
    )
    return new_offer


@router.get("/offers/my", response_model=List[OfferResponse])
async def list_my_offers(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """View offers sent by me or received against my listings."""
    stmt = (
        select(Offer)
        .join(Listing, Offer.listing_id == Listing.id)
        .where(
            (Offer.buyer_id == current_user.id)
            | (Offer.agent_id == current_user.id)
            | (Listing.seller_id == current_user.id)
            | (Listing.agent_id == current_user.id)
        )
        .order_by(Offer.submitted_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/offers/{id}", response_model=OfferResponse)
async def get_offer(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get single offer details. Offer parties only."""
    offer = (await db.execute(select(Offer).where(Offer.id == id))).scalar_one_or_none()
    if not offer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Offer not found")
    listing = await _listing_or_404(db, offer.listing_id)
    await _require_offer_party(offer, listing, current_user)
    return offer


@router.get("/listings/{listing_id}/offers", response_model=ListingBidBoardResponse)
async def get_listing_bid_board(
    listing_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Seller-side ranked bid board: every offer on the listing, highest bid
    first ("jitni bid, utna rank"), with the earliest submission winning ties.
    Because buyers may bid in different currencies, ranking is on a
    USD-equivalent basis (see fx service) — a 100,000 USD bid outranks a
    5,000,000 INR bid even though the raw INR number is larger. Each offer is
    still shown in its own original currency. Sealed bids — only the listing's
    owner or their agent can see the field; a buyer never sees competitors'
    numbers through this endpoint."""
    listing = await _listing_or_404(db, listing_id)
    if current_user.id not in ({listing.seller_id, listing.agent_id} - {None}):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the seller or their agent can view the bid board",
        )

    offer_usd = to_usd_sql(Offer.offer_amount, Offer.currency)
    stmt = (
        select(Offer)
        .where(Offer.listing_id == listing.id)
        .order_by(offer_usd.desc(), Offer.submitted_at.asc())
    )
    result = await db.execute(stmt)
    offers = list(result.scalars().all())

    top = offers[0] if offers else None
    return ListingBidBoardResponse(
        listing_id=listing.id,
        seller_id=listing.seller_id,
        total_bids=len(offers),
        highest_bid=top.offer_amount if top else None,
        best_offer_id=top.id if top else None,
        offers=offers,
    )


@router.put("/offers/{id}/respond", response_model=OfferResponse)
async def respond_to_offer(
    id: str,
    accept: bool,
    note: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Accept or reject an outstanding offer. Seller side only."""
    offer = (await db.execute(select(Offer).where(Offer.id == id))).scalar_one_or_none()
    if not offer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Offer not found")
    listing = await _listing_or_404(db, offer.listing_id)
    await _require_offer_responder(offer, listing, current_user)

    offer.status = OfferStatus.ACCEPTED if accept else OfferStatus.REJECTED
    offer.response_note = note
    offer.responded_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(offer)
    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="offer.respond",
        entity="offer",
        metadata_info={"offer_id": offer.id, "accepted": accept},
    )
    return offer


@router.post("/offers/{id}/counter", response_model=OfferResponse, status_code=status.HTTP_201_CREATED)
async def counter_offer(
    id: str,
    payload: CounterOfferCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Propose structured counter-offer terms. Seller side only."""
    original_offer = (await db.execute(select(Offer).where(Offer.id == id))).scalar_one_or_none()
    if not original_offer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Original offer not found")
    listing = await _listing_or_404(db, original_offer.listing_id)
    await _require_offer_responder(original_offer, listing, current_user)

    original_offer.status = OfferStatus.COUNTERED
    original_offer.responded_at = datetime.now(timezone.utc)

    counter = Offer(
        listing_id=original_offer.listing_id,
        buyer_id=original_offer.buyer_id,
        agent_id=original_offer.agent_id,
        currency=original_offer.currency,
        offer_amount=payload.offer_amount,
        conditions=payload.conditions,
        response_note=payload.response_note,
        validity_hours=payload.validity_hours or original_offer.validity_hours,
        counter_offer_id=original_offer.id,
        status=OfferStatus.PENDING,
    )
    db.add(counter)
    await db.commit()
    await db.refresh(counter)
    return counter


# ============================================================================
# Deal Rooms
# ============================================================================

@router.post("/rooms", response_model=DealRoomResponse, status_code=status.HTTP_201_CREATED)
async def create_deal_room(
    payload: DealRoomCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Initialize a multi-party Deal Room on an ACCEPTED offer. Requester must
    be the offer's buyer or the listing's seller side."""
    offer = (await db.execute(select(Offer).where(Offer.id == payload.offer_id))).scalar_one_or_none()
    if not offer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Offer not found")
    listing = await _listing_or_404(db, payload.listing_id)

    if offer.listing_id != listing.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Offer does not belong to this listing",
        )
    if offer.status != OfferStatus.ACCEPTED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A deal room can only be opened on an accepted offer",
        )
    if current_user.id not in {offer.buyer_id, listing.seller_id, listing.agent_id} - {None}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the buyer or seller side can open the deal room",
        )

    deal_room = DealRoom(
        listing_id=listing.id,
        offer_id=offer.id,
        buyer_id=offer.buyer_id,
        seller_id=listing.seller_id,
        current_stage=DealStage.OFFER_SUBMITTED,
        agreed_price=offer.offer_amount,
        currency=offer.currency,
        earnest_money_amount=offer.earnest_money_amount,
    )
    db.add(deal_room)
    await db.flush()

    # Add core participants
    db.add_all([
        DealParticipant(deal_room_id=deal_room.id, user_id=deal_room.buyer_id, role="buyer"),
        DealParticipant(deal_room_id=deal_room.id, user_id=deal_room.seller_id, role="seller"),
    ])

    # Seed default transaction milestones
    default_milestones = [
        ("Earnest Money Deposit", DealStage.EARNEST_MONEY, 1),
        ("Title Search & Encumbrance Verification", DealStage.LEGAL_VERIFICATION, 2),
        ("Society NOC & Tax Clearance", DealStage.LEGAL_VERIFICATION, 3),
        ("Lender Sanction & Agreement Drafting", DealStage.LOAN_PROCESSING, 4),
        ("Stamp Duty Calculation & Payment", DealStage.REGISTRATION, 5),
        ("Registrar Office Execution & Biometrics", DealStage.REGISTRATION, 6),
        ("Final Escrow Release & Keys Handover", DealStage.POSSESSION, 7),
    ]
    for title, stage, order in default_milestones:
        db.add(DealMilestone(deal_room_id=deal_room.id, title=title, stage=stage, sort_order=order))

    await db.commit()
    await db.refresh(deal_room)
    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="deal.room_created",
        entity="deal_room",
        metadata_info={"deal_room_id": deal_room.id, "offer_id": offer.id},
    )
    return deal_room


@router.get("/rooms", response_model=List[DealRoomResponse])
async def list_deal_rooms(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List transaction rooms the current user participates in."""
    member_room_ids = (
        select(DealParticipant.deal_room_id)
        .where(DealParticipant.user_id == current_user.id, DealParticipant.is_active.is_(True))
    )
    stmt = (
        select(DealRoom)
        .where(
            (DealRoom.buyer_id == current_user.id)
            | (DealRoom.seller_id == current_user.id)
            | (DealRoom.id.in_(member_room_ids))
        )
        .order_by(DealRoom.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()


@router.get("/rooms/{id}", response_model=DealRoomDetailResponse)
async def get_deal_room_detail(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Full Deal Room status: stage gates, escrow references, milestones,
    documents, chat. Deal-room parties only — this contains confidential
    legal and financial material."""
    stmt = (
        select(DealRoom)
        .options(
            selectinload(DealRoom.participants).selectinload(DealParticipant.user),
            selectinload(DealRoom.milestones),
            selectinload(DealRoom.documents),
            selectinload(DealRoom.messages).selectinload(DealMessage.sender),
        )
        .where(DealRoom.id == id)
    )
    room = (await db.execute(stmt)).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal room not found")
    # Nested loader strategies are ignored on refresh, so re-run the eager
    # query after the membership check instead of db.refresh().
    await _require_room_party(db, room, current_user)
    room = (await db.execute(stmt)).scalar_one()
    return room


@router.put("/rooms/{id}/stage", response_model=DealRoomResponse)
async def advance_deal_stage(
    id: str,
    stage: DealStage,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Advance the deal one step along the pipeline. Transitions are validated
    server-side (see _assert_stage_transition): no skipping ahead, no regressing,
    and a closed deal cannot be reopened. Reaching REGISTRATION / POSSESSION also
    stamps the corresponding date."""
    room = await _room_or_404(db, id)
    await _require_room_party(db, room, current_user)

    from_stage = room.current_stage
    _assert_stage_transition(from_stage, stage)

    now = datetime.now(timezone.utc)
    room.current_stage = stage
    if stage == DealStage.REGISTRATION and not room.registration_date:
        room.registration_date = now
    if stage == DealStage.POSSESSION and not room.possession_date:
        room.possession_date = now
    await db.commit()
    await db.refresh(room)
    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="deal.stage_advanced",
        entity="deal_room",
        metadata_info={
            "deal_room_id": room.id,
            "from_stage": from_stage.value,
            "to_stage": stage.value,
        },
    )
    # A completed deal is a real closure, so the credited agents' storefront
    # "closed deals" figure is recomputed here from the completed rooms — derived,
    # not incremented, exactly like the rating. Run after the stage commit so the
    # COUNT sees this room as COMPLETED.
    if stage == DealStage.COMPLETED:
        for agent_user_id in await agent_economy.agent_user_ids_for_room(db, room):
            await agent_economy.recompute_deals_closed(db, agent_user_id)
        await db.commit()
    return room


@router.post("/rooms/{id}/participants", response_model=DealParticipantResponse, status_code=status.HTTP_201_CREATED)
async def add_deal_participant(
    id: str,
    payload: DealParticipantAdd,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Bring a lawyer/lender/inspector into the room. Existing parties only."""
    room = await _room_or_404(db, id)
    await _require_room_party(db, room, current_user)

    # The invitee must be a real account: the response nests their user record,
    # and a ghost participant row would be an unassignable seat at the table.
    invitee = (await db.execute(select(User).where(User.id == payload.user_id))).scalar_one_or_none()
    if not invitee:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    existing = (await db.execute(
        select(DealParticipant).where(
            DealParticipant.deal_room_id == room.id, DealParticipant.user_id == payload.user_id
        )
    )).scalar_one_or_none()
    if existing:
        existing.is_active = True
        existing.role = payload.role
        existing.permissions = payload.permissions
        await db.commit()
    else:
        db.add(DealParticipant(
            deal_room_id=room.id,
            user_id=payload.user_id,
            role=payload.role,
            permissions=payload.permissions,
        ))
        await db.commit()

    # Re-read with the participant's user eager-loaded: the response nests it,
    # and a lazy relationship load inside async serialization raises
    # MissingGreenlet (this endpoint used to 500 for exactly that reason).
    return (await db.execute(
        select(DealParticipant)
        .where(DealParticipant.deal_room_id == room.id, DealParticipant.user_id == payload.user_id)
        .options(selectinload(DealParticipant.user))
    )).scalar_one()


# ============================================================================
# Milestones, Documents, & Deal Messaging
# ============================================================================

@router.put("/rooms/{id}/milestones/{milestone_id}", response_model=DealMilestoneResponse)
async def update_milestone(
    id: str,
    milestone_id: str,
    payload: DealMilestoneUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update milestone status (mark in_progress, completed, blocked)."""
    room = await _room_or_404(db, id)
    await _require_room_party(db, room, current_user)

    milestone = (await db.execute(
        select(DealMilestone).where(DealMilestone.id == milestone_id, DealMilestone.deal_room_id == room.id)
    )).scalar_one_or_none()
    if not milestone:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Milestone not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(milestone, key, value)

    if payload.status == MilestoneStatus.COMPLETED and not milestone.completed_at:
        milestone.completed_at = datetime.now(timezone.utc)
        milestone.completed_by = current_user.id

    await db.commit()
    await db.refresh(milestone)
    return milestone


@router.post("/rooms/{id}/documents", response_model=DealDocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_deal_document(
    id: str,
    payload: DealDocumentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Attach contract, sale deed draft, or bank NOC to the deal room."""
    room = await _room_or_404(db, id)
    await _require_room_party(db, room, current_user)

    doc = DealDocument(
        deal_room_id=room.id,
        uploaded_by=current_user.id,
        status="uploaded",
        **payload.model_dump(),
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)
    return doc


@router.post("/rooms/{id}/messages", response_model=DealMessageResponse, status_code=status.HTTP_201_CREATED)
async def post_deal_message(
    id: str,
    payload: DealMessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Post message or automated milestone event notification inside the room."""
    room = await _room_or_404(db, id)
    await _require_room_party(db, room, current_user)

    msg = DealMessage(
        deal_room_id=room.id,
        sender_id=current_user.id,
        **payload.model_dump(),
    )
    db.add(msg)
    await db.commit()
    await db.refresh(msg)
    return msg


# ============================================================================
# S09: workspace-scoped, record-only transaction milestones
# ============================================================================

ESCROW_TRACKER_DISCLAIMER = (
    "Teyrano does not hold or move customer funds. No payment gateway or escrow provider is connected. "
    "This workspace stores manually recorded milestone statements; they are not payment confirmation, "
    "proof of custody, or independent registry verification."
)
LEGACY_PLACEHOLDER_ATTESTOR_ROLES = {
    "Buyer & Escrow Gateway",
    "Licensed Escrow Compliance Officer",
    "Licensed Escrow Trustee",
    "Government Land Department / Registrar",
}

DEFAULT_ESCROW_MILESTONE_DEFINITIONS = [
    {
        "key": "deposit_initiated",
        "title": "Deposit initiation reported",
        "description": "This record stores a user's report only; it does not initiate or verify a payment.",
        "attested_by_role": None,
        "order": 1,
    },
    {
        "key": "partner_kyc_approved",
        "title": "Partner AML/KYC status recorded",
        "description": "Record externally confirmed status only; Teyrano does not perform identity checks.",
        "attested_by_role": None,
        "order": 2,
    },
    {
        "key": "funds_in_partner_vault",
        "title": "Funds-custody status recorded",
        "description": "Record externally confirmed custody status only; Teyrano does not receive or confirm funds.",
        "attested_by_role": None,
        "order": 3,
    },
    {
        "key": "title_transfer_executed",
        "title": "Title-transfer status recorded",
        "description": "Record an externally confirmed transfer event only; no registry integration is connected.",
        "attested_by_role": None,
        "order": 4,
    },
    {
        "key": "disbursed",
        "title": "Disbursement status recorded",
        "description": "Record externally confirmed disbursement status only; Teyrano does not move funds.",
        "attested_by_role": None,
        "order": 5,
    },
]


def _resolve_escrow_partner_info(room: DealRoom) -> tuple[Optional[str], Optional[str]]:
    """Return only an explicitly recorded name; no provider or licence is inferred."""
    return room.escrow_partner, None


def _escrow_milestone_response(milestone: DealEscrowMilestone) -> EscrowMilestoneItem:
    item = EscrowMilestoneItem.model_validate(milestone)
    # Older rows stored static, unverified provider claims; never expose those as facts.
    item.partner_name = None
    item.partner_license = None
    if item.status != "completed" or item.attested_by_role in LEGACY_PLACEHOLDER_ATTESTOR_ROLES:
        item.attested_by_role = None
    return item


async def _ensure_escrow_milestones(db: AsyncSession, room: DealRoom) -> list[DealEscrowMilestone]:
    existing = (await db.execute(
        select(DealEscrowMilestone)
        .where(DealEscrowMilestone.deal_room_id == room.id)
        .order_by(DealEscrowMilestone.order_index)
    )).scalars().all()

    if existing:
        return list(existing)

    partner_name, partner_license = _resolve_escrow_partner_info(room)
    milestones: list[DealEscrowMilestone] = []
    for item in DEFAULT_ESCROW_MILESTONE_DEFINITIONS:
        m = DealEscrowMilestone(
            deal_room_id=room.id,
            milestone_key=item["key"],
            title=item["title"],
            description=item["description"],
            status="pending",
            partner_name=partner_name,
            partner_license=None,
            partner_reference=room.escrow_reference,
            attested_by_role=None,
            order_index=item["order"],
        )
        db.add(m)
        milestones.append(m)

    await db.commit()
    for m in milestones:
        await db.refresh(m)
    return milestones


@router.get("/rooms/{id}/escrow-tracker", response_model=EscrowTrackerResponse)
async def get_escrow_tracker(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Return a party-scoped local milestone log, not an escrow-provider integration."""
    room = await _room_or_404(db, id)
    await _require_room_party(db, room, current_user)

    milestones = await _ensure_escrow_milestones(db, room)
    partner_name, partner_license = _resolve_escrow_partner_info(room)

    completed_count = sum(1 for m in milestones if m.status == "completed")
    current_milestone_key = None
    for m in milestones:
        if m.status != "completed":
            current_milestone_key = m.milestone_key
            break
    if not current_milestone_key and milestones:
        current_milestone_key = milestones[-1].milestone_key

    return EscrowTrackerResponse(
        deal_room_id=room.id,
        listing_id=room.listing_id,
        agreed_price=room.agreed_price,
        currency=room.currency,
        earnest_money_amount=room.earnest_money_amount,
        earnest_money_status=room.earnest_money_status,
        escrow_partner=room.escrow_partner or partner_name,
        escrow_license=partner_license,
        escrow_reference=room.escrow_reference,
        custody_disclaimer=ESCROW_TRACKER_DISCLAIMER,
        current_milestone_key=current_milestone_key,
        completed_count=completed_count,
        total_count=len(milestones),
        milestones=[_escrow_milestone_response(m) for m in milestones],
    )


@router.post("/rooms/{id}/escrow-tracker/attest", response_model=EscrowTrackerResponse)
async def attest_escrow_milestone(
    id: str,
    payload: EscrowAttestRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record a party's milestone statement; this does not initiate or verify external payment."""
    room = await _room_or_404(db, id)
    await _require_room_party(db, room, current_user)

    # Check attestation permissions:
    participant = (await db.execute(
        select(DealParticipant).where(
            DealParticipant.deal_room_id == room.id,
            DealParticipant.user_id == current_user.id,
            DealParticipant.is_active == True,
        )
    )).scalar_one_or_none()

    is_admin = getattr(current_user, "is_admin", False)
    is_officer = is_admin or (participant and participant.role in ("escrow", "lawyer"))

    if payload.milestone_key == "deposit_initiated":
        if not (is_officer or current_user.id == room.buyer_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only the buyer or a platform escrow officer can record deposit initiation",
            )
    else:
        if not is_officer:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only a platform administrator or designated escrow officer can attest milestones",
            )

    valid_keys = [d["key"] for d in DEFAULT_ESCROW_MILESTONE_DEFINITIONS]
    if payload.milestone_key not in valid_keys:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown milestone key '{payload.milestone_key}'. Valid: {', '.join(valid_keys)}",
        )

    milestones = await _ensure_escrow_milestones(db, room)
    target_idx = next((i for i, m in enumerate(milestones) if m.milestone_key == payload.milestone_key), None)
    if target_idx is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Milestone not found")

    target = milestones[target_idx]

    # Prerequisite check: preceding milestones must be completed
    if payload.status == "completed":
        for i in range(target_idx):
            prev = milestones[i]
            if prev.status != "completed":
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=f"Cannot complete '{target.title}' until prerequisite '{prev.title}' is completed",
                )

    target.status = payload.status
    if payload.status != "pending":
        target.attested_by_role = (
            "Platform administrator" if is_admin
            else participant.role.replace("_", " ").title() if participant
            else "Buyer"
        )
    if payload.partner_reference:
        target.partner_reference = payload.partner_reference
    if payload.status == "completed":
        target.completed_at = datetime.now(timezone.utc)
        target.completed_by_user_id = current_user.id
    if payload.notes:
        target.description = f"{target.description} [Attested: {payload.notes}]"

    # Synchronize deal room status
    if payload.milestone_key == "deposit_initiated" and payload.status == "completed":
        room.earnest_money_status = "reported"
    elif payload.milestone_key == "funds_in_partner_vault" and payload.status == "completed":
        room.earnest_money_status = "funding_reported"
        if room.current_stage == DealStage.OFFER_SUBMITTED:
            room.current_stage = DealStage.EARNEST_MONEY
    elif payload.milestone_key == "disbursed" and payload.status == "completed":
        room.earnest_money_status = "release_reported"

    await db.commit()
    for m in milestones:
        await db.refresh(m)
    await db.refresh(room)

    await log_audit_event(
        db=db,
        user_id=current_user.id,
        action="escrow.milestone_attested",
        entity="deal_escrow_milestone",
        metadata_info={
            "deal_room_id": room.id,
            "milestone_key": payload.milestone_key,
            "status": payload.status,
            "partner_reference": payload.partner_reference,
            "completed_by": current_user.id,
        },
    )

    partner_name, partner_license = _resolve_escrow_partner_info(room)
    completed_count = sum(1 for m in milestones if m.status == "completed")
    current_milestone_key = None
    for m in milestones:
        if m.status != "completed":
            current_milestone_key = m.milestone_key
            break
    if not current_milestone_key and milestones:
        current_milestone_key = milestones[-1].milestone_key

    return EscrowTrackerResponse(
        deal_room_id=room.id,
        listing_id=room.listing_id,
        agreed_price=room.agreed_price,
        currency=room.currency,
        earnest_money_amount=room.earnest_money_amount,
        earnest_money_status=room.earnest_money_status,
        escrow_partner=room.escrow_partner or partner_name,
        escrow_license=partner_license,
        escrow_reference=room.escrow_reference,
        custody_disclaimer=ESCROW_TRACKER_DISCLAIMER,
        current_milestone_key=current_milestone_key,
        completed_count=completed_count,
        total_count=len(milestones),
        milestones=[_escrow_milestone_response(m) for m in milestones],
    )

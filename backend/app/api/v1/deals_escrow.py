"""Deal Room S09 Escrow Tracker routes (workspace-scoped, record-only)."""

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event
from app.models.deal import (
    DealEscrowMilestone,
    DealParticipant,
    DealRoom,
    DealStage,
    EscrowMilestoneKey,
    MilestoneStatus,
)
from app.models.models import User
from app.schemas.escrow_tracker import (
    EscrowAttestRequest,
    EscrowMilestoneItem,
    EscrowTrackerResponse,
)
from app.api.v1.deals import _room_or_404, _require_room_party

router = APIRouter()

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

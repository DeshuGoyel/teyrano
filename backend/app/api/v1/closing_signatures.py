from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.deal import DealRoom, DealParticipant
from app.models.models import User
from app.schemas.closing_signatures import (
    ClosingExecutionResponse,
    SignDeedRequest,
    VerifyEStampRequest,
    NotaryAttestRequest,
)
from app.services.closing_signatures import (
    get_or_create_execution,
    sign_closing_deed,
    verify_statutory_estamp,
    attest_notary_session,
)

router = APIRouter(prefix="/deals/rooms", tags=["Closing Signatures & Deed Execution"])


async def _require_room_party(db: AsyncSession, room: DealRoom, user: User) -> None:
    if getattr(user, "is_admin", False) or user.id in (room.buyer_id, room.seller_id):
        return
    participant = (
        await db.execute(
            select(DealParticipant).where(
                DealParticipant.deal_room_id == room.id,
                DealParticipant.user_id == user.id,
                DealParticipant.is_active.is_(True),
            )
        )
    ).scalar_one_or_none()
    if not participant:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Deal room is restricted to its buyer, seller, agent and conveyancer",
        )


@router.get("/{id}/closing-execution", response_model=ClosingExecutionResponse)
async def get_closing_execution(
    id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve closing deed execution status, e-stamp duty details, and notary records."""
    room = (await db.execute(select(DealRoom).where(DealRoom.id == id))).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal room not found")
    await _require_room_party(db, room, current_user)

    execution = await get_or_create_execution(db, room, current_user)
    return execution


@router.post("/{id}/closing-execution/sign", response_model=ClosingExecutionResponse)
async def sign_deed(
    id: str,
    payload: SignDeedRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Sign closing deed execution using provider reference (UAE PASS, Aadhaar eSign, DocuSign)."""
    room = (await db.execute(select(DealRoom).where(DealRoom.id == id))).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal room not found")
    await _require_room_party(db, room, current_user)

    execution = await get_or_create_execution(db, room, current_user)
    client_ip = request.client.host if request.client else "127.0.0.1"

    try:
        updated = await sign_closing_deed(
            db=db,
            execution_id=execution.id,
            user=current_user,
            signing_method=payload.signing_method,
            signature_ref=payload.signature_ref,
            client_ip=client_ip,
        )
        return updated
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/{id}/closing-execution/verify-estamp", response_model=ClosingExecutionResponse)
async def verify_estamp(
    id: str,
    payload: VerifyEStampRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Verify statutory e-stamp duty certificate and record challan reference."""
    room = (await db.execute(select(DealRoom).where(DealRoom.id == id))).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal room not found")
    await _require_room_party(db, room, current_user)

    execution = await get_or_create_execution(db, room, current_user)
    updated = await verify_statutory_estamp(
        db=db,
        execution_id=execution.id,
        certificate_no=payload.e_stamp_certificate_no,
        stamp_duty_amount=payload.stamp_duty_amount,
        currency=payload.currency,
        challan_ref=payload.e_stamp_challan_ref,
        user=current_user,
    )
    return updated


@router.post("/{id}/closing-execution/attest-notary", response_model=ClosingExecutionResponse)
async def attest_notary(
    id: str,
    payload: NotaryAttestRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Record licensed Remote Online Notarization (RON) attestation and commission license."""
    room = (await db.execute(select(DealRoom).where(DealRoom.id == id))).scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal room not found")
    await _require_room_party(db, room, current_user)

    execution = await get_or_create_execution(db, room, current_user)
    updated = await attest_notary_session(
        db=db,
        execution_id=execution.id,
        session_id=payload.notary_session_id,
        notary_name=payload.notary_name,
        license_no=payload.notary_license_no,
        status=payload.notary_status,
        user=current_user,
    )
    return updated

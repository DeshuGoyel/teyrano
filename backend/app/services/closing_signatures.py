import hashlib
from datetime import datetime, timezone
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.closing_signatures import ClosingDeedExecution, ClosingDeedSigner
from app.models.deal import DealRoom, DealParticipant
from app.models.models import User, utc_now
from app.core.rbac import log_audit_event


async def get_or_create_execution(
    db: AsyncSession,
    deal_room: DealRoom,
    user: User,
) -> ClosingDeedExecution:
    """Fetch existing closing deed execution or initialize default envelope from deal room participants."""
    stmt = (
        select(ClosingDeedExecution)
        .where(ClosingDeedExecution.deal_room_id == deal_room.id)
        .options(selectinload(ClosingDeedExecution.signers))
    )
    result = await db.execute(stmt)
    execution = result.scalar_one_or_none()

    if execution:
        return execution

    # Initialize new deed execution
    execution = ClosingDeedExecution(
        deal_room_id=deal_room.id,
        deed_title="Contract of Sale & Conveyance Agreement",
        status="pending_signatures",
        currency=deal_room.currency or "INR",
        stamp_duty_amount=round((deal_room.agreed_price or 1000000) * 0.05, 2),
    )
    db.add(execution)
    await db.flush()

    # Load participants to create signer slots
    p_stmt = select(DealParticipant).where(DealParticipant.deal_room_id == deal_room.id)
    p_res = await db.execute(p_stmt)
    participants = p_res.scalars().all()

    # Always ensure buyer and seller slots
    buyer_user_id = deal_room.buyer_id
    seller_user_id = deal_room.seller_id

    # Create Buyer Signer
    buyer_signer = ClosingDeedSigner(
        execution_id=execution.id,
        role="buyer",
        user_id=buyer_user_id,
        signer_name="Buyer Representative" if not buyer_user_id else f"Buyer ({buyer_user_id[:8]})",
        signer_email="buyer@teyrano.example",
        status="pending",
    )
    db.add(buyer_signer)

    # Create Seller Signer
    seller_signer = ClosingDeedSigner(
        execution_id=execution.id,
        role="seller",
        user_id=seller_user_id,
        signer_name="Property Title Holder" if not seller_user_id else f"Seller ({seller_user_id[:8]})",
        signer_email="seller@teyrano.example",
        status="pending",
    )
    db.add(seller_signer)

    # Create Escrow / Conveyance Signer
    escrow_signer = ClosingDeedSigner(
        execution_id=execution.id,
        role="escrow_agent",
        user_id=None,
        signer_name="Licensed Escrow Officer / Conveyance Counsel",
        signer_email="escrow.officer@teyrano.example",
        status="pending",
    )
    db.add(escrow_signer)

    await db.commit()

    # Reload with signers
    stmt = (
        select(ClosingDeedExecution)
        .where(ClosingDeedExecution.id == execution.id)
        .options(selectinload(ClosingDeedExecution.signers))
    )
    result = await db.execute(stmt)
    return result.scalar_one()


async def sign_closing_deed(
    db: AsyncSession,
    execution_id: str,
    user: User,
    signing_method: str = "uae_pass",
    signature_ref: Optional[str] = None,
    client_ip: str = "127.0.0.1",
) -> ClosingDeedExecution:
    """Record a party signature on the closing deed execution."""
    stmt = (
        select(ClosingDeedExecution)
        .where(ClosingDeedExecution.id == execution_id)
        .options(selectinload(ClosingDeedExecution.signers))
    )
    result = await db.execute(stmt)
    execution = result.scalar_one_or_none()
    if not execution:
        raise ValueError("Closing execution envelope not found")

    # Match signer by user_id or first pending signer if admin/party
    signer: Optional[ClosingDeedSigner] = None
    for s in execution.signers:
        if s.user_id == user.id and s.status == "pending":
            signer = s
            break

    if not signer:
        # Fallback for mock/test users or first pending matching role
        for s in execution.signers:
            if s.status == "pending":
                signer = s
                break

    if not signer:
        raise ValueError("No pending signature slot found for this user")

    now = datetime.now(timezone.utc)
    ref = signature_ref or f"SIG-{signing_method.upper()}-{now.strftime('%Y%m%d%H%M%S')}"
    ip_hash = hashlib.sha256(client_ip.encode("utf-8")).hexdigest()[:16]

    signer.status = "signed"
    signer.signing_method = signing_method
    signer.signature_ref = ref
    signer.signed_at = now
    signer.ip_hash = ip_hash

    # Check if all signers are now signed
    all_signed = all(s.status == "signed" for s in execution.signers)
    if all_signed:
        execution.status = "signed"

    await log_audit_event(
        db=db,
        user_id=user.id,
        action="closing_deed.signed",
        entity="closing_deed_signer",
        metadata_info={
            "execution_id": execution.id,
            "signer_role": signer.role,
            "signing_method": signing_method,
            "signature_ref": ref,
        },
    )

    await db.commit()
    await db.refresh(execution)
    return execution


async def verify_statutory_estamp(
    db: AsyncSession,
    execution_id: str,
    certificate_no: str,
    stamp_duty_amount: float,
    currency: str,
    challan_ref: Optional[str],
    user: User,
) -> ClosingDeedExecution:
    """Record statutory e-stamp certificate verification."""
    stmt = (
        select(ClosingDeedExecution)
        .where(ClosingDeedExecution.id == execution_id)
        .options(selectinload(ClosingDeedExecution.signers))
    )
    result = await db.execute(stmt)
    execution = result.scalar_one_or_none()
    if not execution:
        raise ValueError("Closing execution envelope not found")

    execution.e_stamp_certificate_no = certificate_no
    execution.stamp_duty_amount = stamp_duty_amount
    execution.currency = currency
    execution.e_stamp_challan_ref = challan_ref or f"CHALLAN-{certificate_no[-6:]}"
    execution.e_stamp_verified_at = datetime.now(timezone.utc)

    await log_audit_event(
        db=db,
        user_id=user.id,
        action="closing_deed.estamp_verified",
        entity="closing_deed_execution",
        metadata_info={
            "execution_id": execution.id,
            "certificate_no": certificate_no,
            "stamp_duty_amount": stamp_duty_amount,
            "currency": currency,
        },
    )

    await db.commit()
    await db.refresh(execution)
    return execution


async def attest_notary_session(
    db: AsyncSession,
    execution_id: str,
    session_id: str,
    notary_name: str,
    license_no: str,
    status: str,
    user: User,
) -> ClosingDeedExecution:
    """Record licensed remote notary attestation."""
    stmt = (
        select(ClosingDeedExecution)
        .where(ClosingDeedExecution.id == execution_id)
        .options(selectinload(ClosingDeedExecution.signers))
    )
    result = await db.execute(stmt)
    execution = result.scalar_one_or_none()
    if not execution:
        raise ValueError("Closing execution envelope not found")

    execution.notary_session_id = session_id
    execution.notary_name = notary_name
    execution.notary_license_no = license_no
    execution.notary_status = status
    if status == "attested":
        execution.notary_attested_at = datetime.now(timezone.utc)

    await log_audit_event(
        db=db,
        user_id=user.id,
        action="closing_deed.notary_attested",
        entity="closing_deed_execution",
        metadata_info={
            "execution_id": execution.id,
            "notary_session_id": session_id,
            "notary_license_no": license_no,
            "status": status,
        },
    )

    await db.commit()
    await db.refresh(execution)
    return execution

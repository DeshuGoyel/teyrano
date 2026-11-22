import uuid
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException

from app.models.handover_snagging import HandoverSnaggingReport
from app.models.deal import DealRoom
from app.schemas.handover_snagging import LogSnagsRequest, UpdateSnaggingStatusRequest
from app.core.rbac import log_audit_event


async def _assert_deal_room_party(db: AsyncSession, deal_room_id: str, user_id: str) -> DealRoom:
    result = await db.execute(select(DealRoom).where(DealRoom.id == deal_room_id))
    room = result.scalar_one_or_none()
    if not room:
        raise HTTPException(status_code=404, detail="Deal room not found")
    if room.buyer_id != user_id and room.seller_id != user_id:
        raise HTTPException(status_code=403, detail="Forbidden: You are not a party in this deal room")
    return room


async def get_or_create_handover_snagging(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
) -> HandoverSnaggingReport:
    room = await _assert_deal_room_party(db, deal_room_id, user_id)

    stmt = select(HandoverSnaggingReport).where(HandoverSnaggingReport.deal_room_id == deal_room_id)
    res = await db.execute(stmt)
    report = res.scalar_one_or_none()

    if not report:
        seed_snags = [
            {
                "id": str(uuid.uuid4())[:8],
                "category": "civil",
                "title": "Hairline plaster shrinkage crack near master balcony lintel",
                "location": "Master Bedroom",
                "severity": "minor",
                "status": "contractor_fixing",
                "photo_evidence_url": "https://vault.teyrano.internal/evidence/snags/civil-balcony.jpg",
                "contractor_response": "Polymer putty grouting and touch-up repainting scheduled.",
            },
            {
                "id": str(uuid.uuid4())[:8],
                "category": "electrical",
                "title": "Dual-pole circuit breaker trips on continuous load",
                "location": "Main Distribution Board (DB-1)",
                "severity": "critical",
                "status": "open",
                "photo_evidence_url": "https://vault.teyrano.internal/evidence/snags/db-breaker.jpg",
                "contractor_response": "Subcontractor electrician to replace with Schneider 32A MCB.",
            },
            {
                "id": str(uuid.uuid4())[:8],
                "category": "plumbing",
                "title": "Angle valve drip in guest powder room under-counter washbasin",
                "location": "Guest Bathroom",
                "severity": "major",
                "status": "open",
                "photo_evidence_url": "https://vault.teyrano.internal/evidence/snags/plumbing-powder.jpg",
                "contractor_response": "Gasket replacement queued before final inspection.",
            },
        ]

        crit_count = sum(1 for s in seed_snags if s["severity"] == "critical")
        maj_count = sum(1 for s in seed_snags if s["severity"] == "major")
        min_count = sum(1 for s in seed_snags if s["severity"] == "minor")
        resolved_count = sum(1 for s in seed_snags if s["status"] == "verified_resolved")

        report = HandoverSnaggingReport(
            id=str(uuid.uuid4()),
            deal_room_id=deal_room_id,
            property_id=room.listing_id or "prop-unknown",
            inspector_role="rics_certified_partner",
            snags_total_count=len(seed_snags),
            snags_resolved_count=resolved_count,
            critical_snags_count=crit_count,
            major_snags_count=maj_count,
            minor_snags_count=min_count,
            snags_data=seed_snags,
            inspection_date="2026-11-20",
            rectification_deadline="2026-12-05",
            rera_defect_liability_active=True,
            status="snags_logged",
            contractor_signoff=False,
            buyer_signoff=False,
        )
        db.add(report)
        await db.commit()
        await db.refresh(report)

        await log_audit_event(
            db=db,
            user_id=user_id,
            action="HANDOVER_SNAGGING_CREATED",
            entity=f"deal_room:{deal_room_id}",
            metadata_info={"report_id": report.id, "snags_count": report.snags_total_count},
        )

    return report


async def log_snags_items(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: LogSnagsRequest,
) -> HandoverSnaggingReport:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    report = await get_or_create_handover_snagging(db, deal_room_id, user_id)

    snags_dict_list = [s.model_dump() for s in payload.snags]
    report.snags_data = snags_dict_list
    report.snags_total_count = len(snags_dict_list)
    report.snags_resolved_count = sum(1 for s in snags_dict_list if s.get("status") == "verified_resolved")
    report.critical_snags_count = sum(1 for s in snags_dict_list if s.get("severity") == "critical")
    report.major_snags_count = sum(1 for s in snags_dict_list if s.get("severity") == "major")
    report.minor_snags_count = sum(1 for s in snags_dict_list if s.get("severity") == "minor")

    if payload.inspector_role:
        report.inspector_role = payload.inspector_role
    if payload.inspection_date:
        report.inspection_date = payload.inspection_date
    if payload.rectification_deadline:
        report.rectification_deadline = payload.rectification_deadline

    if report.snags_resolved_count == report.snags_total_count and report.snags_total_count > 0:
        report.status = "re_inspected_passed"
    else:
        report.status = "snags_logged"

    await db.commit()
    await db.refresh(report)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="HANDOVER_SNAGS_LOGGED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={
            "report_id": report.id,
            "snags_total": report.snags_total_count,
            "critical": report.critical_snags_count,
        },
    )

    return report


async def update_snagging_status(
    db: AsyncSession,
    deal_room_id: str,
    user_id: str,
    payload: UpdateSnaggingStatusRequest,
) -> HandoverSnaggingReport:
    await _assert_deal_room_party(db, deal_room_id, user_id)
    report = await get_or_create_handover_snagging(db, deal_room_id, user_id)

    report.status = payload.status
    if payload.contractor_signoff is not None:
        report.contractor_signoff = payload.contractor_signoff
    if payload.buyer_signoff is not None:
        report.buyer_signoff = payload.buyer_signoff

    await db.commit()
    await db.refresh(report)

    await log_audit_event(
        db=db,
        user_id=user_id,
        action="HANDOVER_SNAGGING_STATUS_UPDATED",
        entity=f"deal_room:{deal_room_id}",
        metadata_info={"report_id": report.id, "status": report.status, "buyer_signoff": report.buyer_signoff},
    )

    return report

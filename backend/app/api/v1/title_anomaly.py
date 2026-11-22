"""API Router for AI-Assisted Title Encumbrance Anomaly Detector (Slice S57)."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.title_anomaly import (
    TitleEncumbranceReportResponse,
    TriggerTitleAnomalyScanRequest,
)
from app.services import title_anomaly as title_service

router = APIRouter(prefix="/deals/rooms", tags=["Title Encumbrance Anomaly Detector"])


@router.get(
    "/{deal_room_id}/title-anomaly-report",
    response_model=TitleEncumbranceReportResponse,
    status_code=status.HTTP_200_OK,
)
async def get_title_anomaly_report(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve or initialize the 13-year title encumbrance anomaly report."""
    return await title_service.get_or_create_title_anomaly_report(
        db=db, deal_room_id=deal_room_id, current_user=current_user
    )


@router.post(
    "/{deal_room_id}/title-anomaly-report/scan",
    response_model=TitleEncumbranceReportResponse,
    status_code=status.HTTP_200_OK,
)
async def trigger_title_anomaly_scan(
    deal_room_id: str,
    payload: TriggerTitleAnomalyScanRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Trigger an on-demand OCR clause scan across title and Sub-Registrar EC records."""
    return await title_service.trigger_title_anomaly_scan(
        db=db, deal_room_id=deal_room_id, payload=payload, current_user=current_user
    )

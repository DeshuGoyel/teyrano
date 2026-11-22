"""API Router for Automated Digital PoA Video KYC & Notary Timestamping (Slice S55)."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.poa_video_kyc import (
    PoAVideoKYCResponse,
    PoAVideoKYCSubmitRequest,
    PoANotaryTimestampRequest,
)
from app.services.poa_video_kyc import (
    get_or_create_poa_video_kyc,
    submit_poa_video_kyc,
    timestamp_poa_notary,
)

router = APIRouter(prefix="/attestations/workflows", tags=["PoA Video KYC"])


@router.get(
    "/{workflow_id}/video-kyc",
    response_model=PoAVideoKYCResponse,
    summary="Get PoA Video KYC identity verification and notary timestamp",
)
async def get_video_kyc_endpoint(
    workflow_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_or_create_poa_video_kyc(db, workflow_id, current_user)


@router.post(
    "/{workflow_id}/video-kyc/submit",
    response_model=PoAVideoKYCResponse,
    summary="Complete video liveliness session and passport facial match",
)
async def submit_video_kyc_endpoint(
    workflow_id: str,
    payload: PoAVideoKYCSubmitRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await submit_poa_video_kyc(db, workflow_id, payload, current_user)


@router.patch(
    "/{workflow_id}/video-kyc/notarize",
    response_model=PoAVideoKYCResponse,
    summary="Record accredited remote notary public timestamp and seal",
)
async def notarize_video_kyc_endpoint(
    workflow_id: str,
    payload: PoANotaryTimestampRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await timestamp_poa_notary(db, workflow_id, payload, current_user)

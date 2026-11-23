"""API Router for Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk (Slice S56)."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import get_current_user
from app.models.models import User
from app.schemas.utility_billing import (
    PropertyUtilityDeskResponse,
    CreateUtilityAccountRequest,
    RecordBillPaymentRequest,
)
from app.services.utility_billing import (
    get_or_create_utility_desk,
    add_utility_account,
    record_bill_payment,
)

router = APIRouter(prefix="/deals/rooms", tags=["Utility & Municipality Manager"])


@router.get(
    "/{deal_room_id}/utility-manager",
    response_model=PropertyUtilityDeskResponse,
    summary="Get utility accounts, recurring civic assessments, and auto-debit status",
)
async def get_utility_desk_endpoint(
    deal_room_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_or_create_utility_desk(db, deal_room_id, current_user)


@router.post(
    "/{deal_room_id}/utility-manager/accounts",
    response_model=PropertyUtilityDeskResponse,
    summary="Add a new utility or municipality tax account",
)
async def add_utility_account_endpoint(
    deal_room_id: str,
    payload: CreateUtilityAccountRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await add_utility_account(db, deal_room_id, payload, current_user)


@router.post(
    "/{deal_room_id}/utility-manager/bills/{bill_id}/record-payment",
    response_model=PropertyUtilityDeskResponse,
    summary="Record payment clearance reference for utility bill",
)
async def record_bill_payment_endpoint(
    deal_room_id: str,
    bill_id: str,
    payload: RecordBillPaymentRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await record_bill_payment(db, deal_room_id, bill_id, payload, current_user)

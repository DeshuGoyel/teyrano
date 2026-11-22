"""Admin CRUD for versioned jurisdiction tax rules (S06).

Platform-admin only (``require_platform_admin`` → ``get_current_admin``):
these rows feed the all-in-cost calculator, so an unreviewed or client-supplied
rule would be a fabricated number wearing a source label. Every state change is
audit-logged; rules are retired, never deleted, so past estimates stay
traceable to the rule version that produced them.
"""
from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.rbac import require_platform_admin, log_audit_event
from app.models.models import User
from app.models.tax_rules import TaxRule

router = APIRouter(tags=["Tax rules (admin)"])

ALLOWED_STATUSES = ("draft", "active", "retired")
ALLOWED_CHARGE_FIELDS = {
    "stamp_duty_rate", "stamp_duty_bands", "registration_rate", "registration_cap",
    "gst_rate", "tds_rate", "tds_threshold", "legal_fee", "society_transfer_fee",
    "currency",
}


class TaxRuleIn(BaseModel):
    country_code: str = Field(min_length=2, max_length=2)
    state_code: Optional[str] = Field(default=None, max_length=16)
    charge_fields: dict
    source_citation: str = Field(min_length=5, max_length=500)
    source_url: Optional[str] = Field(default=None, max_length=500)
    effective_from: date
    local_counsel_reviewed: bool = False

    @field_validator("country_code")
    @classmethod
    def upper_country(cls, v: str) -> str:
        return v.strip().upper()

    @field_validator("charge_fields")
    @classmethod
    def known_fields_only(cls, v: dict) -> dict:
        unknown = set(v) - ALLOWED_CHARGE_FIELDS
        if unknown:
            raise ValueError(f"Unknown charge fields: {sorted(unknown)}")
        if not v:
            raise ValueError("charge_fields must not be empty")
        return v


class TaxRuleStatusIn(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def known_status(cls, v: str) -> str:
        if v not in ALLOWED_STATUSES:
            raise ValueError(f"status must be one of {ALLOWED_STATUSES}")
        return v


class TaxRuleOut(BaseModel):
    id: str
    country_code: str
    state_code: Optional[str]
    charge_fields: dict
    source_citation: str
    source_url: Optional[str]
    effective_from: date
    status: str
    created_by_user_id: str
    reviewed_by_user_id: Optional[str]
    last_reviewed_on: Optional[date]
    local_counsel_reviewed: bool

    model_config = ConfigDict(from_attributes=True)


def _to_out(row: TaxRule) -> TaxRuleOut:
    return TaxRuleOut(
        id=row.id, country_code=row.country_code, state_code=row.state_code,
        charge_fields=row.charge_fields, source_citation=row.source_citation,
        source_url=row.source_url, effective_from=row.effective_from,
        status=row.status, created_by_user_id=row.created_by_user_id,
        reviewed_by_user_id=row.reviewed_by_user_id,
        last_reviewed_on=row.last_reviewed_on,
        local_counsel_reviewed=row.local_counsel_reviewed,
    )


@router.get("/admin/tax-rules", response_model=List[TaxRuleOut])
async def list_tax_rules(
    country_code: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_platform_admin),
):
    stmt = select(TaxRule).order_by(TaxRule.country_code, TaxRule.state_code, TaxRule.effective_from.desc())
    if country_code:
        stmt = stmt.where(TaxRule.country_code == country_code.strip().upper())
    if status_filter:
        if status_filter not in ALLOWED_STATUSES:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"status must be one of {ALLOWED_STATUSES}")
        stmt = stmt.where(TaxRule.status == status_filter)
    rows = (await db.execute(stmt)).scalars().all()
    return [_to_out(r) for r in rows]


@router.post("/admin/tax-rules", response_model=TaxRuleOut, status_code=status.HTTP_201_CREATED)
async def create_tax_rule(
    payload: TaxRuleIn, request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_platform_admin),
):
    row = TaxRule(
        country_code=payload.country_code,
        state_code=(payload.state_code or "").strip().upper() or None if payload.state_code else None,
        charge_fields=payload.charge_fields,
        source_citation=payload.source_citation.strip(),
        source_url=payload.source_url,
        effective_from=payload.effective_from,
        status="draft",
        created_by_user_id=admin.id,
        local_counsel_reviewed=payload.local_counsel_reviewed,
    )
    db.add(row)
    await db.flush()
    await log_audit_event(db, admin.id, "tax_rule.create", f"tax_rule:{row.id}", {"country": row.country_code, "state": row.state_code})
    return _to_out(row)


@router.post("/admin/tax-rules/{rule_id}/status", response_model=TaxRuleOut)
async def set_tax_rule_status(
    rule_id: str, payload: TaxRuleStatusIn, request: Request,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(require_platform_admin),
):
    row = (await db.execute(select(TaxRule).where(TaxRule.id == rule_id))).scalars().first()
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tax rule not found")
    if row.status == payload.status:
        raise HTTPException(status.HTTP_409_CONFLICT, f"Rule is already {row.status}")
    if payload.status == "active" and not row.local_counsel_reviewed:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "A rule can only go active after local_counsel_reviewed is confirmed true",
        )
    row.status = payload.status
    row.reviewed_by_user_id = admin.id
    row.last_reviewed_on = date.today()
    await log_audit_event(db, admin.id, f"tax_rule.{payload.status}", f"tax_rule:{row.id}", {"from": row.status})
    await db.refresh(row)
    return _to_out(row)

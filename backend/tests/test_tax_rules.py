"""S06 — versioned jurisdiction tax rules: admin CRUD, audit, fail-closed resolve.

Covers: admin-only access (403 for ordinary users), citation required,
unknown charge fields rejected, activate gated on local counsel review,
retire-not-delete, resolve_pack_async preferring an active DB rule over the
reference packs and falling back fail-closed for unknown countries.
"""
import pytest
from datetime import date
from httpx import AsyncClient
from app.core.security import create_access_token, get_password_hash
from app.models.models import User
from app.services.country_packs import resolve_pack, resolve_pack_async, UnsupportedChargeRules
from app.core.database import Base
from app.models.tax_rules import TaxRule

AUTH = "/api/v1/auth"
API = "/api/v1/admin/tax-rules"

VALID_RULE = {
    "country_code": "AE",
    "state_code": None,
    "charge_fields": {"stamp_duty_rate": 0.04, "currency": "AED"},
    "source_citation": "Dubai Land Department transfer fee schedule (4% of consideration)",
    "source_url": "https://dubailand.gov.ae",
    "effective_from": "2026-01-01",
    "local_counsel_reviewed": False,
}


async def _make_admin(is_admin: bool) -> str:
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as session:
        user = User(
            email=f"taxrules_{'admin' if is_admin else 'user'}@teyrano.example",
            name="Tax Rules Tester",
            password_hash=get_password_hash("Passw0rd123!"),
            is_admin=is_admin,
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
        return create_access_token(user.id)


@pytest.mark.asyncio
async def test_tax_rules_require_platform_admin(async_client: AsyncClient):
    user_token = await _make_admin(False)
    res = await async_client.get(API, headers={"Authorization": f"Bearer {user_token}"})
    assert res.status_code == 403
    res = await async_client.post(API, headers={"Authorization": f"Bearer {user_token}"}, json=VALID_RULE)
    assert res.status_code == 403
    res = await async_client.get(API)
    assert res.status_code in (401, 403)


@pytest.mark.asyncio
async def test_create_requires_citation_and_known_fields(async_client: AsyncClient):
    token = await _make_admin(True)
    hdr = {"Authorization": f"Bearer {token}"}

    bad = dict(VALID_RULE, source_citation="x")
    res = await async_client.post(API, headers=hdr, json=bad)
    assert res.status_code == 422

    bad = dict(VALID_RULE, charge_fields={"invented_fee_rate": 0.99})
    res = await async_client.post(API, headers=hdr, json=bad)
    assert res.status_code == 422

    res = await async_client.post(API, headers=hdr, json=VALID_RULE)
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["status"] == "draft"
    assert body["local_counsel_reviewed"] is False


@pytest.mark.asyncio
async def test_activate_gated_on_counsel_review_then_retire(async_client: AsyncClient):
    token = await _make_admin(True)
    hdr = {"Authorization": f"Bearer {token}"}

    res = await async_client.post(API, headers=hdr, json=VALID_RULE)
    rule_id = res.json()["id"]

    # Cannot activate without local counsel review
    res = await async_client.post(f"{API}/{rule_id}/status", headers=hdr, json={"status": "active"})
    assert res.status_code == 422, res.text

    from tests.conftest import TestSessionLocal
    from sqlalchemy import select
    async with TestSessionLocal() as session:
        row = (await session.execute(select(TaxRule).where(TaxRule.id == rule_id))).scalars().first()
        row.local_counsel_reviewed = True
        await session.commit()

    res = await async_client.post(f"{API}/{rule_id}/status", headers=hdr, json={"status": "active"})
    assert res.status_code == 200
    assert res.json()["status"] == "active"
    assert res.json()["reviewed_by_user_id"] is not None

    # Retire, never delete
    res = await async_client.post(f"{API}/{rule_id}/status", headers=hdr, json={"status": "retired"})
    assert res.status_code == 200
    assert res.json()["status"] == "retired"
    async with TestSessionLocal() as session:
        row = (await session.execute(select(TaxRule).where(TaxRule.id == rule_id))).scalars().first()
        assert row is not None


@pytest.mark.asyncio
async def test_resolve_pack_async_prefers_active_db_rule():
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as session:
        session.add(TaxRule(
            country_code="AE", state_code=None,
            charge_fields={"stamp_duty_rate": 0.04, "currency": "AED"},
            source_citation="DLD transfer fee schedule (4%)",
            effective_from=date(2026, 1, 1), status="active", local_counsel_reviewed=True,
            created_by_user_id="test",
        ))
        await session.commit()

    from app.services.country_packs import _normalize_state
    pack = await resolve_pack_async(TestSessionLocal(), "AE", None)
    assert pack.stamp_duty_rate == pytest.approx(0.04)
    assert pack.currency == "AED"
    assert any("DLD transfer fee schedule" in line for line in pack.provenance)


@pytest.mark.asyncio
async def test_resolve_pack_async_falls_back_and_fails_closed():
    from tests.conftest import TestSessionLocal
    # Unknown country: no DB rule, no reference pack → fail closed
    with pytest.raises(UnsupportedChargeRules):
        await resolve_pack_async(TestSessionLocal(), "ZZ", None)
    # Reference-pack fallback still works for IN
    pack = await resolve_pack_async(TestSessionLocal(), "IN", "MH")
    assert pack.stamp_duty_rate == pytest.approx(resolve_pack("IN", "MH").stamp_duty_rate)

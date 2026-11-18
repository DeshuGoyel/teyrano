"""Evidence-vault (verifications) hardening tests.

Before this slice the whole verifications router was unauthenticated and lived
in a process-global dict that shipped a pre-built record with all 7 badges
"passed": any anonymous caller could read/fabricate a "fully verified"
cryptographic certificate for any property_id. These tests pin the new
guarantees:

- writes require a bearer token and a real property;
- a ledger starts honest (0 passed) and only becomes fully_verified after 7
  real, authenticated badge sign-offs, stamped with the caller's identity;
- one tenant cannot edit (or see) another tenant's ledger;
- the public certificate only ever reflects the persisted, honest state.
"""
import io
import pytest
from httpx import AsyncClient

from tests.conftest import TestSessionLocal
from app.models.property import Property, PropertyType

pytestmark = pytest.mark.asyncio

AUTH = "/api/v1/auth"
VERIF = "/api/v1/verifications"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str, name: str = "Owner"):
    res = await client.post(f"{AUTH}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": name, "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _uid(client, headers) -> str:
    me = await client.get(f"{AUTH}/me", headers=headers)
    assert me.status_code == 200, me.text
    return me.json()["id"]


async def _create_property(client, owner_headers, title="Sea-facing Villa", city="Mumbai") -> str:
    uid = await _uid(client, owner_headers)
    prop = Property(owner_id=uid, title=title, city=city, property_type=PropertyType.VILLA)
    async with TestSessionLocal() as session:
        session.add(prop)
        await session.commit()
        pid = prop.id
    return pid


async def _audit(client, headers, property_id, badge, passed=True):
    return await client.post(f"{VERIF}/audit-badge", headers=headers, json={
        "property_id": property_id, "badge_number": badge, "passed": passed,
        "registry_source": "MahaRERA Portal", "reference_number": f"REF-{badge}",
        "auditor_name": "Impersonator X",  # must be ignored for identity
    })


async def test_writes_require_authentication(async_client: AsyncClient):
    # Anonymous callers cannot touch the ledger.
    assert (await async_client.get(f"{VERIF}/queue")).status_code == 401
    assert (await async_client.post(f"{VERIF}/audit-badge", json={
        "property_id": "ghost", "badge_number": 1, "passed": True,
        "registry_source": "x", "reference_number": "y", "auditor_name": "Anyone",
    })).status_code == 401
    res = await async_client.post(
        f"{VERIF}/upload-deed",
        data={"property_id": "ghost", "doc_type": "title_deed"},
        files={"file": ("deed.pdf", io.BytesIO(b"%PDF fake"), "application/pdf")},
    )
    assert res.status_code == 401
    # A public certificate for an unknown property is 404 (public read, no fabrication).
    assert (await async_client.get(f"{VERIF}/ghost/certificate")).status_code == 404


async def test_cannot_mint_certificate_for_nonexistent_property(async_client: AsyncClient):
    owner = await _register(async_client, "verif.forge@secmail.io")
    res = await _audit(async_client, owner, "does-not-exist", 1)
    assert res.status_code == 404  # property must be real
    assert (await async_client.get(f"{VERIF}/does-not-exist/certificate")).status_code == 404


async def test_ledger_starts_honest_and_stamps_authenticated_auditor(async_client: AsyncClient):
    owner = await _register(async_client, "verif.honest@secmail.io", name="Genuine Auditor")
    pid = await _create_property(async_client, owner)

    # Queue starts empty (no fabricated seed).
    q = await async_client.get(f"{VERIF}/queue", headers=owner)
    assert q.status_code == 200, q.text
    assert q.json()["queue_length"] == 0

    r = await _audit(async_client, owner, pid, 1)
    assert r.status_code == 200, r.text
    assert r.json()["total_passed"] == 1
    assert r.json()["status"] == "in_review"

    cert = await async_client.get(f"{VERIF}/{pid}/certificate")
    assert cert.status_code == 200, cert.text
    body = cert.json()
    assert body["overall_score"] == 1
    assert body["is_fully_verified"] is False
    # Identity comes from the authenticated caller, not the body's auditor_name.
    assert body["checks"]["check_1"]["auditor"] == "Genuine Auditor"
    assert body["checks"]["check_1"]["provided_label"] == "Impersonator X"
    assert body["cryptographic_seal"].startswith("SHA256:")


async def test_fully_verified_only_after_seven_real_badges(async_client: AsyncClient):
    owner = await _register(async_client, "verif.full@secmail.io")
    pid = await _create_property(async_client, owner)

    for badge in range(1, 7):
        assert (await _audit(async_client, owner, pid, badge)).status_code == 200
    # Six passed → still in_review.
    cert6 = await async_client.get(f"{VERIF}/{pid}/certificate")
    assert cert6.json()["overall_score"] == 6
    assert cert6.json()["is_fully_verified"] is False

    assert (await _audit(async_client, owner, pid, 7)).status_code == 200
    cert7 = await async_client.get(f"{VERIF}/{pid}/certificate")
    assert cert7.json()["overall_score"] == 7
    assert cert7.json()["is_fully_verified"] is True


async def test_cross_tenant_cannot_edit_or_see_ledger(async_client: AsyncClient):
    owner = await _register(async_client, "verif.tenantA@secmail.io")
    stranger = await _register(async_client, "verif.tenantB@secmail.io")
    pid = await _create_property(async_client, owner, title="Private Penthouse")

    # Owner records evidence + a badge.
    up = await async_client.post(
        f"{VERIF}/upload-deed", headers=owner,
        data={"property_id": pid, "doc_type": "title_deed"},
        files={"file": ("deed.pdf", io.BytesIO(b"%PDF-deed-bytes"), "application/pdf")},
    )
    assert up.status_code == 200, up.text
    assert up.json()["sha256_seal"]
    assert (await _audit(async_client, owner, pid, 1)).status_code == 200

    # A stranger in another workspace is refused and sees nothing of it.
    denied = await _audit(async_client, stranger, pid, 2)
    assert denied.status_code == 403
    sq = await async_client.get(f"{VERIF}/queue", headers=stranger)
    assert sq.json()["queue_length"] == 0

    # Platform admin (tier-4) may act cross-tenant.
    from app.core.config import settings
    original = settings.BOOTSTRAP_ADMIN_EMAILS
    settings.BOOTSTRAP_ADMIN_EMAILS = ["verif.admin@secmail.io"]
    try:
        admin = await _register(async_client, "verif.admin@secmail.io")
        ok = await _audit(async_client, admin, pid, 2)
        assert ok.status_code == 200, ok.text
    finally:
        settings.BOOTSTRAP_ADMIN_EMAILS = original

"""Multi-tenant isolation tests for the CRM slice.

Proves the tenancy boundary the vision doc calls non-negotiable
("cross-tenant defects = zero", "no frontend-only permissions"): every CRM
read/write is scoped server-side to the caller's verified workspace, a foreign
record is invisible (404), a foreign workspace named explicitly is rejected
(403), and the dashboard reports real numbers rather than the previously
hard-coded 42 / 185000 telemetry.
"""
import pytest
from httpx import AsyncClient

pytestmark = pytest.mark.asyncio

BASE = "/api/v1/auth"
CRM = "/api/v1/crm"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(f"{BASE}/register", json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Agent", "password": PW})
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _mk_contact(client, hdr, first="Alice"):
    res = await client.post(f"{CRM}/contacts", headers=hdr,
                            json={"first_name": first, "contact_type": "buyer", "email": f"{first}@x.com"})
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def _mk_pipeline(client, hdr):
    res = await client.post(f"{CRM}/pipelines", headers=hdr,
                            json={"name": "Buy Pipeline", "pipeline_type": "buying",
                                  "stages": [{"name": "New", "sort_order": 0}]})
    assert res.status_code == 201, res.text
    return res.json()["id"]


async def _mk_lead(client, hdr, contact_id, pipeline_id):
    res = await client.post(f"{CRM}/leads", headers=hdr,
                            json={"contact_id": contact_id, "pipeline_id": pipeline_id, "source": "website"})
    assert res.status_code == 201, res.text
    return res.json()


async def test_crm_crud_happy_path(async_client: AsyncClient):
    hdr = await _register(async_client, "crm.a@secmail.io")
    cid = await _mk_contact(async_client, hdr)
    pid = await _mk_pipeline(async_client, hdr)
    lead = await _mk_lead(async_client, hdr, cid, pid)

    assert lead["workspace_id"]
    assert lead["ai_score"] == 0.0  # no fabricated 75 baseline

    listed = await async_client.get(f"{CRM}/leads", headers=hdr)
    assert listed.status_code == 200
    assert any(l["id"] == lead["id"] for l in listed.json())

    detail = await async_client.get(f"{CRM}/leads/{lead['id']}", headers=hdr)
    assert detail.status_code == 200
    assert detail.json()["contact"]["id"] == cid


async def test_cross_tenant_lead_read_returns_404(async_client: AsyncClient):
    a = await _register(async_client, "crm.a2@secmail.io")
    b = await _register(async_client, "crm.b2@secmail.io")

    b_lead = await _mk_lead(async_client, b, await _mk_contact(async_client, b), await _mk_pipeline(async_client, b))

    # Tenant A cannot see tenant B's lead by id, even though it exists.
    res = await async_client.get(f"{CRM}/leads/{b_lead['id']}", headers=a)
    assert res.status_code == 404

    # And B's lead never appears in A's listing.
    listed = await async_client.get(f"{CRM}/leads", headers=a)
    assert all(l["id"] != b_lead["id"] for l in listed.json())


async def test_cross_tenant_update_returns_404(async_client: AsyncClient):
    a = await _register(async_client, "crm.a3@secmail.io")
    b = await _register(async_client, "crm.b3@secmail.io")

    b_lead = await _mk_lead(async_client, b, await _mk_contact(async_client, b), await _mk_pipeline(async_client, b))

    res = await async_client.put(f"{CRM}/leads/{b_lead['id']}", headers=a, json={"status": "won"})
    assert res.status_code == 404

    # Confirm the record is untouched in B's workspace.
    still = await async_client.get(f"{CRM}/leads/{b_lead['id']}", headers=b)
    assert still.status_code == 200
    assert still.json()["status"] != "won"


async def test_foreign_workspace_header_rejected_403(async_client: AsyncClient):
    a = await _register(async_client, "crm.a4@secmail.io")
    b = await _register(async_client, "crm.b4@secmail.io")

    b_lead = await _mk_lead(async_client, b, await _mk_contact(async_client, b), await _mk_pipeline(async_client, b))
    b_ws = b_lead["workspace_id"]

    # A explicitly naming B's workspace is a membership violation → 403,
    # regardless of the object-level id.
    res = await async_client.get(f"{CRM}/leads", headers={**a, "X-Workspace-Id": b_ws})
    assert res.status_code == 403

    # A cannot create a contact inside B's workspace either.
    create = await async_client.post(f"{CRM}/contacts", headers={**a, "X-Workspace-Id": b_ws},
                                     json={"first_name": "Intruder", "contact_type": "buyer"})
    assert create.status_code == 403


async def test_dashboard_reports_real_scoped_numbers(async_client: AsyncClient):
    a = await _register(async_client, "crm.a5@secmail.io")
    cid = await _mk_contact(async_client, a)
    pid = await _mk_pipeline(async_client, a)
    for i in range(3):
        await _mk_lead(async_client, a, cid, pid)

    res = await async_client.get(f"{CRM}/dashboard", headers=a)
    assert res.status_code == 200
    data = res.json()

    # Real counts derived from this workspace, not the old hard-coded 42 / 185000.
    assert data["active_leads"] == 3
    assert data["deals_closed_month"] == 0
    assert data["revenue_month"] == 0
    assert data["total_listings"] == 0
    assert data["conversion_rate"] == 0.0
    assert data["active_leads"] != 42


async def test_lead_requires_contact_in_same_workspace(async_client: AsyncClient):
    a = await _register(async_client, "crm.a6@secmail.io")
    b = await _register(async_client, "crm.b6@secmail.io")

    b_contact = await _mk_contact(async_client, b, first="Bravo")
    a_pipeline = await _mk_pipeline(async_client, a)

    # A tries to build a lead from B's contact id → rejected as not-in-workspace.
    res = await async_client.post(f"{CRM}/leads", headers=a,
                                  json={"contact_id": b_contact, "pipeline_id": a_pipeline, "source": "website"})
    assert res.status_code == 404

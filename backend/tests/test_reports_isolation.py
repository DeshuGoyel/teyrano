"""Report read/export tenant isolation (BOLA regression).

A report synthesizes a tenant's documents and tasks into an executive summary,
so ``GET /reports/{id}`` and ``/reports/{id}/export`` are tenant-sensitive reads.
Before the fix they checked only authentication, not workspace membership, which
let any logged-in user pull *another* tenant's report just by knowing its id —
the classic broken-object-level-authorization defect the vault already guards
against. Proven here:

1. A member (owner/editor of the owning workspace) can read and export -> 200.
2. An authenticated user from a different workspace is denied -> 403 on both the
   read and the export, and no synthesized content leaks.
3. A non-existent id -> 404 (we do not assert existence for an arbitrary id).
"""

# R1 refocus: these tests exercise routes that register only when the module
# is in LABS_MODULES (reports). Off = skipped, never silently green.
from labs_marks import need

import pytest
from httpx import AsyncClient

# R1: merged list - a plain reassignment would clobber the labs-module skipif.
pytestmark = [need('reports'), pytest.mark.asyncio]

AUTH = "/api/v1/auth"
PW = "StrongPass123!"


async def _register(client: AsyncClient, email: str):
    res = await client.post(
        f"{AUTH}/register",
        json={"accepted_terms": True, "accepted_privacy_notice": True, "email": email, "name": "Outsider User", "password": PW},
    )
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


async def _make_report(client: AsyncClient, editor_token: str, ws_id: str) -> str:
    # These are read/export authorization tests, not evidence that a mock can
    # generate reports. Seed an existing synthetic report explicitly.
    from app.models.models import Report
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as db:
        report = Report(workspace_id=ws_id, type="executive", format="markdown", content="Synthetic tenant report")
        db.add(report)
        await db.commit()
        await db.refresh(report)
        return report.id


async def test_member_can_read_and_export(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    editor = seed_test_users["editor"]["token"]
    owner = seed_test_users["owner"]["token"]
    rid = await _make_report(async_client, editor, ws_id)

    read = await async_client.get(f"/api/v1/reports/{rid}", headers={"Authorization": f"Bearer {owner}"})
    assert read.status_code == 200, read.text
    assert read.json()["workspace_id"] == ws_id

    export = await async_client.get(
        f"/api/v1/reports/{rid}/export",
        params={"format": "csv"},
        headers={"Authorization": f"Bearer {owner}"},
    )
    assert export.status_code == 200


async def test_cross_tenant_read_and_export_denied(async_client: AsyncClient, seed_test_users: dict):
    ws_id = seed_test_users["workspace_id"]
    editor = seed_test_users["editor"]["token"]
    rid = await _make_report(async_client, editor, ws_id)

    outsider = await _register(async_client, "report.outsider@secmail.io")

    read = await async_client.get(f"/api/v1/reports/{rid}", headers=outsider)
    assert read.status_code == 403
    # The synthesized tenant summary must never be present in the refusal body.
    assert "content" not in read.json()

    export = await async_client.get(f"/api/v1/reports/{rid}/export", headers=outsider)
    assert export.status_code == 403


async def test_missing_report_is_404(async_client: AsyncClient, seed_test_users: dict):
    owner = seed_test_users["owner"]["token"]
    res = await async_client.get(
        "/api/v1/reports/does-not-exist-00000000",
        headers={"Authorization": f"Bearer {owner}"},
    )
    assert res.status_code == 404

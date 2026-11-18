"""CRM dashboard monthly KPIs must be actually monthly, and closable.

Two honesty defects in /crm/dashboard (ai-honesty invariant 12: an advertised
metric is a claim; "a default value is not a measurement"):

1. ``deals_closed_month`` / ``revenue_month`` are named for a month but the
   query summed *all-time* won leads - a lead marked WON last year counted
   "this month" forever.
2. ``revenue_month`` and ``avg_closing_days`` could never be non-zero: neither
   ``LeadCreate`` nor ``LeadUpdate`` exposed ``deal_value`` or
   ``actual_close_date``, and a transition to WON stamped no date. So the
   dashboard advertised revenue and closing telemetry it had no way to record.

The fix makes the claim true rather than softening the label: a lead moving to
WON is dated, deal value / close date are recordable and readable on the lead,
and the two ``_month`` fields are scoped to the current UTC calendar month.
"""
from datetime import datetime, timedelta, timezone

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


async def _mk_lead(client, hdr):
    contact = await client.post(f"{CRM}/contacts", headers=hdr, json={
        "first_name": "Zara", "contact_type": "buyer", "email": f"zara{id(client)}@x.com",
    })
    assert contact.status_code == 201, contact.text
    pipeline = await client.post(f"{CRM}/pipelines", headers=hdr, json={
        "name": "Buy", "pipeline_type": "buying", "stages": [{"name": "New", "sort_order": 0}],
    })
    assert pipeline.status_code == 201, pipeline.text
    lead = await client.post(f"{CRM}/leads", headers=hdr, json={
        "contact_id": contact.json()["id"], "pipeline_id": pipeline.json()["id"], "source": "website",
    })
    assert lead.status_code == 201, lead.text
    return lead.json()["id"]


def _month_start_utc() -> datetime:
    now = datetime.now(timezone.utc)
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


async def test_marking_a_lead_won_dates_it_and_counts_it_this_month(async_client: AsyncClient):
    hdr = await _register(async_client, "crm.win.a@secmail.io")
    lead_id = await _mk_lead(async_client, hdr)

    upd = await async_client.put(
        f"{CRM}/leads/{lead_id}", headers=hdr,
        json={"status": "won", "deal_value": 500000, "deal_currency": "INR"},
    )
    assert upd.status_code == 200, upd.text

    detail = (await async_client.get(f"{CRM}/leads/{lead_id}", headers=hdr)).json()
    # A closure is dated even though the caller supplied no date: the transition
    # to WON is the closure event, and an undated closure can't be attributed to
    # any period.
    assert detail["actual_close_date"], detail
    # deal_value is recordable and readable (was silently dropped before).
    assert detail["deal_value"] == 500000, detail

    dash = (await async_client.get(f"{CRM}/dashboard", headers=hdr)).json()
    assert dash["deals_closed_month"] == 1, dash
    assert dash["revenue_month"] == 500000.0, dash


async def test_a_closure_in_a_previous_month_is_not_counted_this_month(
    async_client: AsyncClient
):
    """The core monthly-vs-all-time falsifier: a lead won last month moves the
    all-time conversion rate but must not inflate deals_closed_month/revenue."""
    hdr = await _register(async_client, "crm.win.b@secmail.io")
    lead_id = await _mk_lead(async_client, hdr)

    last_month = _month_start_utc() - timedelta(days=1)  # still in the prior month
    upd = await async_client.put(
        f"{CRM}/leads/{lead_id}", headers=hdr,
        json={
            "status": "won",
            "deal_value": 700000,
            "deal_currency": "INR",
            "actual_close_date": last_month.isoformat(),
        },
    )
    assert upd.status_code == 200, upd.text

    dash = (await async_client.get(f"{CRM}/dashboard", headers=hdr)).json()
    # Not counted this month (it closed in a prior one)...
    assert dash["deals_closed_month"] == 0, dash
    assert dash["revenue_month"] == 0.0, dash
    # ...but the all-time conversion telemetry still sees the win.
    assert dash["conversion_rate"] == 100.0, dash


async def test_the_supplied_close_date_is_respected_not_overwritten(
    async_client: AsyncClient
):
    """Auto-stamping must not clobber an explicitly recorded close date."""
    hdr = await _register(async_client, "crm.win.c@secmail.io")
    lead_id = await _mk_lead(async_client, hdr)

    explicit = "2026-01-15T10:30:00+00:00"
    await async_client.put(
        f"{CRM}/leads/{lead_id}", headers=hdr,
        json={"status": "won", "actual_close_date": explicit},
    )
    detail = (await async_client.get(f"{CRM}/leads/{lead_id}", headers=hdr)).json()
    stored = datetime.fromisoformat(detail["actual_close_date"])
    assert stored.month == 1 and stored.year == 2026, detail["actual_close_date"]

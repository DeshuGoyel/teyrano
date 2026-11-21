"""Payment plan API workflows: create, list, mark milestone paid.

A plan is the buyer's own schedule; marking a milestone paid records intent,
never money movement (Teyrano never holds customer funds).
"""
from datetime import datetime, timedelta, timezone

import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token
from app.models.models import User, Membership, Workspace, RoleEnum
from tests.test_public_listings import db, home

pytestmark = pytest.mark.asyncio


def auth(user):
    return {'Authorization': 'Bearer ' + create_access_token(user.id)}


def time(days=2):
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def plan_payload(listing_id):
    return {
        'listing_id': listing_id,
        'total_price': 8500000,
        'currency': 'INR',
        'status': 'active',
        'milestones': [
            {'label': 'Booking (10%)', 'percentage': 10, 'due_date': time(0)},
            {'label': 'On excavation (15%)', 'percentage': 15, 'due_date': time(90)},
            {'label': 'Possession (75%)', 'percentage': 75, 'due_date': time(365)},
        ],
    }


@pytest_asyncio.fixture
async def owner_workspace(db):
    """Owner in a fresh workspace so get_active_workspace resolves."""
    owner = User(email='planowner@example.test', name='Plan Owner', password_hash='unused')
    db.add(owner); await db.flush()
    ws = Workspace(name='Plan WS', owner_id=owner.id, plan='pro')
    db.add(ws); await db.flush()
    db.add(Membership(workspace_id=ws.id, user_id=owner.id, role=RoleEnum.OWNER))
    await db.commit()
    return owner, auth(owner)


async def test_create_plan_percentages_must_sum_to_100(db, async_client, owner_workspace):
    listing, _, _ = await home(db)
    owner, headers = owner_workspace
    payload = plan_payload(listing.id)
    payload['milestones'][2]['percentage'] = 70
    res = await async_client.post('/api/v1/payment-plans', headers=headers, json=payload)
    assert res.status_code == 422, res.text


async def test_create_list_and_mark_paid(db, async_client, owner_workspace):
    listing, _, _ = await home(db)
    owner, headers = owner_workspace

    res = await async_client.post('/api/v1/payment-plans', headers=headers, json=plan_payload(listing.id))
    assert res.status_code == 201, res.text
    plan = res.json()
    assert [m['sequence'] for m in plan['milestones']] == [1, 2, 3]

    # stranger cannot see it (no workspace -> 400; workspace without the plan -> 404)
    stranger = User(email='stranger@example.test', name='S', password_hash='unused')
    db.add(stranger); await db.commit()
    res = await async_client.get(f"/api/v1/payment-plans/{plan['id']}", headers=auth(stranger))
    assert res.status_code in (400, 403, 404)

    # list scoped to owner's workspace
    res = await async_client.get(f'/api/v1/payment-plans?listing_id={listing.id}', headers=headers)
    assert res.status_code == 200 and len(res.json()) == 1

    # mark milestone 1 paid
    m1 = plan['milestones'][0]
    res = await async_client.patch(
        f"/api/v1/payment-plans/{plan['id']}/milestones/{m1['id']}",
        headers=headers, json={'paid': True, 'version_guard': 0})
    assert res.status_code == 200, res.text
    assert res.json()['milestones'][0]['paid'] is True and res.json()['milestones'][0]['paid_at']

    # second update needs a fresh guard
    m2 = plan['milestones'][1]
    res = await async_client.patch(
        f"/api/v1/payment-plans/{plan['id']}/milestones/{m2['id']}",
        headers=headers, json={'paid': True, 'version_guard': 0})
    assert res.status_code == 409
    res = await async_client.patch(
        f"/api/v1/payment-plans/{plan['id']}/milestones/{m2['id']}",
        headers=headers, json={'paid': True, 'version_guard': 1})
    assert res.status_code == 200 and res.json()['milestones'][1]['paid'] is True

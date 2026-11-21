"""Registry observation API workflows: record, list, tenancy scoping.

An observation is a price a workspace saw at a registry, with the source
named. No observation means an empty list - never an estimate.
"""
from datetime import date, timedelta

import pytest
import pytest_asyncio
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token
from app.models.models import User, Membership, Workspace, RoleEnum
from tests.test_public_listings import db, home

pytestmark = pytest.mark.asyncio


def auth(user):
    return {'Authorization': 'Bearer ' + create_access_token(user.id)}


def obs_payload(listing_id, price=8100000, when=date(2026, 1, 15)):
    return {
        'listing_id': listing_id,
        'observed_price': price,
        'currency': 'INR',
        'observed_on': when.isoformat(),
        'source': 'Sub-registrar deed record (sample)',
    }


@pytest_asyncio.fixture
async def owner_workspace(db):
    """Owner in a fresh workspace so get_active_workspace resolves."""
    owner = User(email='registryowner@example.test', name='Registry Owner', password_hash='unused')
    db.add(owner); await db.flush()
    ws = Workspace(name='Registry WS', owner_id=owner.id, plan='pro')
    db.add(ws); await db.flush()
    db.add(Membership(workspace_id=ws.id, user_id=owner.id, role=RoleEnum.OWNER))
    await db.commit()
    return owner, auth(owner)


async def test_record_and_list_observations(db, async_client, owner_workspace):
    listing, _, _ = await home(db)
    owner, headers = owner_workspace

    res = await async_client.post('/api/v1/registry-observations', headers=headers,
                                  json=obs_payload(listing.id, price=8100000, when=date(2026, 1, 15)))
    assert res.status_code == 201, res.text
    first = res.json()
    assert first['observed_price'] == '8100000.00'
    assert first['currency'] == 'INR'

    res = await async_client.post('/api/v1/registry-observations', headers=headers,
                                  json=obs_payload(listing.id, price=8400000, when=date(2026, 6, 10)))
    assert res.status_code == 201, res.text

    res = await async_client.get('/api/v1/registry-observations', headers=headers)
    assert res.status_code == 200, res.text
    rows = res.json()
    assert len(rows) == 2
    assert rows[0]['observed_on'] <= rows[1]['observed_on']

    res = await async_client.get(f'/api/v1/registry-observations?listing_id={listing.id}', headers=headers)
    assert res.status_code == 200
    assert len(res.json()) == 2


async def test_observation_requires_positive_price_and_source(db, async_client, owner_workspace):
    listing, _, _ = await home(db)
    owner, headers = owner_workspace

    bad = obs_payload(listing.id)
    bad['observed_price'] = 0
    res = await async_client.post('/api/v1/registry-observations', headers=headers, json=bad)
    assert res.status_code == 422, res.text

    bad = obs_payload(listing.id)
    bad['source'] = ''
    res = await async_client.post('/api/v1/registry-observations', headers=headers, json=bad)
    assert res.status_code == 422, res.text


async def test_observations_are_workspace_scoped(db, async_client, owner_workspace):
    """A second workspace sees none of the first workspace's observations."""
    listing, _, _ = await home(db)
    owner, headers = owner_workspace
    res = await async_client.post('/api/v1/registry-observations', headers=headers, json=obs_payload(listing.id))
    assert res.status_code == 201, res.text

    stranger = User(email='registrystranger@example.test', name='Stranger', password_hash='unused')
    db.add(stranger); await db.flush()
    ws = Workspace(name='Stranger WS', owner_id=stranger.id, plan='pro')
    db.add(ws); await db.flush()
    db.add(Membership(workspace_id=ws.id, user_id=stranger.id, role=RoleEnum.OWNER))
    await db.commit()

    res = await async_client.get('/api/v1/registry-observations',
                                 headers={'Authorization': 'Bearer ' + create_access_token(stranger.id)})
    assert res.status_code == 200, res.text
    assert res.json() == []


async def test_observation_on_unknown_listing_404(db, async_client, owner_workspace):
    owner, headers = owner_workspace
    res = await async_client.post('/api/v1/registry-observations', headers=headers,
                                  json=obs_payload('00000000-0000-0000-0000-000000000000'))
    assert res.status_code == 404, res.text

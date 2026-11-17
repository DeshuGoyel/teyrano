import pytest
import pytest_asyncio
from fastapi import HTTPException
from sqlalchemy import select
from app.core.security import create_access_token
from app.models.models import User, AuditLog
from app.models.listing_publication import ListingPublication
from tests.test_public_listings import home


@pytest_asyncio.fixture
async def db():
    from tests.conftest import TestSessionLocal
    async with TestSessionLocal() as session:
        yield session


async def principal(db, admin=False):
    user = User(email=f"review-{admin}@example.test", name="Review user", password_hash="unused", is_admin=admin)
    db.add(user)
    await db.commit()
    return user, {"Authorization": f"Bearer {create_access_token(user.id)}"}


def decision(**kwargs):
    return {"decision": "approve", "source": "owner-provided", "evidence_reference": "PRIVATE-CONSENT-REF",
            "reason": "Reviewed provider publication permission", "acknowledge_consent_review": True, **kwargs}


@pytest.mark.asyncio
async def test_admin_approval_browse_revocation_and_audit(db, async_client):
    listing, prop, _ = await home(db, publication=False)
    admin, headers = await principal(db, True)
    url = f"/api/v1/admin/listing-publications/{listing.id}"
    assert (await async_client.get('/api/listings')).json()['items'] == []
    res = await async_client.put(url, headers=headers, json=decision())
    assert res.status_code == 200, res.text
    assert res.json()['consent_verified'] is True
    body = (await async_client.get('/api/listings')).json()
    assert body['total'] == 1 and body['items'][0]['status'] == 'unknown'
    assert body['items'][0]['checks_done'] == []
    assert body['items'][0]['location']['approx_lat'] != prop.geo_lat
    assert 'PRIVATE-CONSENT-REF' not in str(body)
    publication = await db.get(ListingPublication, listing.id)
    assert publication.reviewed_by == admin.id
    assert publication.consent_reference == 'PRIVATE-CONSENT-REF'
    res = await async_client.put(url, headers=headers, json=decision(decision='revoke', reason='Provider withdrew permission'))
    assert res.status_code == 200 and not res.json()['consent_verified']
    assert (await async_client.get('/api/listings')).json()['items'] == []
    actions = (await db.scalars(select(AuditLog).where(AuditLog.user_id == admin.id))).all()
    assert {row.action for row in actions} == {'listing.publication.approve', 'listing.publication.revoke'}
    assert 'PRIVATE-CONSENT-REF' not in str([row.metadata_info for row in actions])


@pytest.mark.asyncio
async def test_non_admin_and_anonymous_cannot_read_or_grant_cross_tenant_consent(db, async_client):
    listing, _, _ = await home(db, publication=False)
    _, headers = await principal(db)
    for auth, expected in [({}, 401), (headers, 403)]:
        assert (await async_client.get('/api/v1/admin/listing-publications', headers=auth)).status_code == expected
        assert (await async_client.put(f'/api/v1/admin/listing-publications/{listing.id}', headers=auth, json=decision())).status_code == expected
    assert await db.get(ListingPublication, listing.id) is None


@pytest.mark.asyncio
@pytest.mark.parametrize('options,override', [
    ({'demo': True}, {}), ({'publication': False, 'city': 'Uncurated city'}, {}),
    ({'publication': False}, {'source': 'agent-provided'}),
])
async def test_approval_refuses_demo_unknown_location_and_unnamed_agent(db, async_client, options, override):
    listing, _, _ = await home(db, **options)
    _, headers = await principal(db, True)
    response = await async_client.put(f'/api/v1/admin/listing-publications/{listing.id}', headers=headers, json=decision(**override))
    assert response.status_code == 409


@pytest.mark.asyncio
@pytest.mark.parametrize('override', [
    {'acknowledge_consent_review': False}, {'evidence_reference': '  '}, {'source': None},
    {'reviewed_by': 'forged-user'}, {'approx_lat': 19.1234567},
])
async def test_review_input_is_validated_and_identity_coordinates_cannot_be_forged(db, async_client, override):
    listing, _, _ = await home(db, publication=False)
    _, headers = await principal(db, True)
    res = await async_client.put(f'/api/v1/admin/listing-publications/{listing.id}', headers=headers, json=decision(**override))
    assert res.status_code == 422
    assert await db.get(ListingPublication, listing.id) is None


@pytest.mark.asyncio
async def test_failed_audit_does_not_commit_publication_consent(db, async_client, monkeypatch):
    listing, _, _ = await home(db, publication=False)
    _, headers = await principal(db, True)
    async def failed_audit(*args, **kwargs):
        raise HTTPException(503, 'Audit unavailable')
    monkeypatch.setattr('app.api.v1.publication_review.log_audit_event', failed_audit)
    res = await async_client.put(f'/api/v1/admin/listing-publications/{listing.id}', headers=headers, json=decision())
    assert res.status_code == 503
    assert await db.get(ListingPublication, listing.id) is None


@pytest.mark.asyncio
async def test_queue_pagination_and_nonexistent_listing(db, async_client):
    await home(db, publication=False)
    await home(db, index=1, publication=False)
    _, headers = await principal(db, True)
    pages = [(await async_client.get(f'/api/v1/admin/listing-publications?page={p}&limit=1', headers=headers)).json() for p in (1, 2)]
    assert all(p['total'] == 2 for p in pages)
    assert pages[0]['items'][0]['listing_id'] != pages[1]['items'][0]['listing_id']
    assert (await async_client.put('/api/v1/admin/listing-publications/missing', headers=headers, json=decision())).status_code == 404

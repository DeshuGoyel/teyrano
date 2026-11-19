"""Actual API/database workflows; no calendar, email, or visibility side effects."""
from datetime import datetime, timedelta, timezone
import pytest
import pytest_asyncio
from sqlalchemy import func, select
from fastapi import HTTPException
from app.models.models import User, AuditLog
from app.models.property import Listing, ListingStatus
from app.models.listing_publication import ListingPublication
from app.models.listing_requests import ViewingRequest, ListingIssueReport
from app.core.security import create_access_token
from tests.test_public_listings import home
from tests.conftest import TestSessionLocal

pytestmark = pytest.mark.asyncio


@pytest_asyncio.fixture
async def db():
    async with TestSessionLocal() as session:
        yield session


async def person(db, name, admin=False):
    user = User(email=name+'@example.test', name=name, password_hash='unused', is_admin=admin)
    db.add(user); await db.commit()
    return user, auth(user)


def auth(user):
    return {'Authorization': 'Bearer '+create_access_token(user.id)}


def time(days=2):
    return (datetime.now(timezone.utc)+timedelta(days=days)).isoformat()


async def viewing(client, listing, headers):
    res = await client.post(f'/api/v1/listings/{listing.id}/viewing-requests', headers=headers, json={'proposed_at': time()})
    assert res.status_code == 201, res.text
    return res.json()


async def issue(client, listing, headers):
    res = await client.post(f'/api/v1/listings/{listing.id}/issue-reports', headers=headers,
                            json={'category': 'price', 'description': 'PRIVATE reported price discrepancy'})
    assert res.status_code == 201, res.text
    return res.json()


async def test_buyer_owner_agree_same_time_audited_and_duplicate_closed(db, async_client):
    listing, _, owner = await home(db)
    buyer, headers = await person(db, 'buyer')
    item = await viewing(async_client, listing, headers)
    assert item['status']=='requested' and not item['can_accept'] and item['confirmed_at'] is None
    assert (await async_client.post(f'/api/v1/listings/{listing.id}/viewing-requests', headers=headers,
                                   json={'proposed_at': time(3)})).status_code == 409
    url='/api/v1/viewing-requests/'+item['id']
    assert (await async_client.patch(url, headers=headers, json={'action':'accept','version':1})).status_code==409
    accepted=await async_client.patch(url, headers=auth(owner), json={'action':'accept','version':1})
    assert accepted.status_code==200, accepted.text
    assert accepted.json()['status']=='confirmed' and accepted.json()['confirmed_at'] and accepted.json()['version']==2
    stale=await async_client.patch(url, headers=headers, json={'action':'cancel','version':1})
    assert stale.status_code==409
    cancelled=await async_client.patch(url, headers=headers, json={'action':'cancel','version':2})
    assert cancelled.json()['status']=='cancelled'
    assert (await async_client.patch(url, headers=auth(owner), json={'action':'accept','version':3})).status_code==409
    await viewing(async_client, listing, headers)
    audit=(await db.scalars(select(AuditLog).where(AuditLog.action.like('viewing.%')))).all()
    assert {row.action for row in audit}=={'viewing.requested','viewing.accept','viewing.cancel'}
    assert all('proposed_at' not in row.metadata_info for row in audit)
    # No CRM appointment/calendar or communication was manufactured.
    from app.models.crm import SiteVisit, CommunicationLog
    for model in (SiteVisit, CommunicationLog):
        assert await db.scalar(select(func.count()).select_from(model))==0


async def test_alternate_time_requires_opposite_party_and_latest_version(db, async_client):
    listing, _, owner=await home(db)
    _, headers=await person(db,'buyer')
    item=await viewing(async_client,listing,headers);url='/api/v1/viewing-requests/'+item['id']
    proposal=await async_client.patch(url,headers=auth(owner),json={'action':'propose','proposed_at':time(4),'version':1})
    assert proposal.status_code==200 and proposal.json()['status']=='proposed'
    assert (await async_client.patch(url,headers=auth(owner),json={'action':'accept','version':2})).status_code==409
    assert (await async_client.patch(url,headers=headers,json={'action':'accept','version':1})).status_code==409
    response=await async_client.patch(url,headers=headers,json={'action':'accept','version':2})
    assert response.status_code==200 and response.json()['status']=='confirmed'
    assert response.json()['proposed_at']==proposal.json()['proposed_at']


async def test_private_viewings_isolate_strangers_admins_and_current_agent(db, async_client):
    listing, _, owner=await home(db)
    buyer, headers=await person(db,'buyer'); agent, agent_headers=await person(db,'agent')
    _, stranger=await person(db,'stranger');_, admin=await person(db,'admin',True)
    listing.agent_id=agent.id;await db.commit()
    item=await viewing(async_client,listing,headers);url='/api/v1/viewing-requests/'+item['id']
    for other in (stranger, admin):
        assert (await async_client.get(url,headers=other)).status_code==404
        assert (await async_client.patch(url,headers=other,json={'action':'accept','version':1})).status_code==404
        assert (await async_client.get('/api/v1/viewing-requests?scope=incoming',headers=other)).json()['items']==[]
    incoming=(await async_client.get('/api/v1/viewing-requests?scope=incoming',headers=agent_headers)).json()
    assert incoming['total']==1 and incoming['items'][0]['role']=='manager'
    assert 'PRIVATE STREET' not in str(incoming) and 'geo_lat' not in str(incoming)
    assert (await async_client.patch(url,headers=agent_headers,json={'action':'decline','version':1})).status_code==200
    assert (await async_client.get('/api/v1/viewing-requests?scope=mine',headers=auth(owner))).json()['total']==0


@pytest.mark.parametrize('options', [{'authorized':False},{'publication':False},{'demo':True},{'status':ListingStatus.DRAFT},{'status':ListingStatus.WITHDRAWN}])
async def test_intake_never_accepts_private_or_unconsented_listing(db,async_client,options):
    listing,_,_=await home(db,**options);_,headers=await person(db,'buyer')
    for suffix,payload in [('viewing-requests',{'proposed_at':time()}),('issue-reports',{'category':'other','description':'Private report details'})]:
        assert (await async_client.post(f'/api/v1/listings/{listing.id}/{suffix}',headers=headers,json=payload)).status_code==404
    assert await db.scalar(select(func.count()).select_from(ViewingRequest))==0
    assert await db.scalar(select(func.count()).select_from(ListingIssueReport))==0


async def test_explicit_unavailability_refuses_viewing_but_allows_report(db,async_client):
    listing,_,owner=await home(db,available=False);_,headers=await person(db,'buyer')
    assert (await async_client.post(f'/api/v1/listings/{listing.id}/viewing-requests',headers=headers,json={'proposed_at':time()})).status_code==409
    await issue(async_client,listing,headers)
    assert (await async_client.post(f'/api/v1/listings/{listing.id}/issue-reports',headers=auth(owner),json={'category':'other','description':'Private report details'})).status_code==409


@pytest.mark.parametrize('change',['withdraw','revoke','agent','buyer_becomes_owner'])
async def test_agreement_rechecks_current_listing_authority(db,async_client,change):
    listing,_,owner=await home(db);buyer,headers=await person(db,'buyer')
    agent, agent_headers=await person(db,'agent');listing.agent_id=agent.id;await db.commit()
    item=await viewing(async_client,listing,headers);url='/api/v1/viewing-requests/'+item['id']
    actor=auth(owner)
    if change=='withdraw':listing.status=ListingStatus.WITHDRAWN
    if change=='revoke':(await db.get(ListingPublication,listing.id)).consent_verified=False
    if change=='agent':listing.agent_id=None;actor=agent_headers
    if change=='buyer_becomes_owner':listing.seller_id=buyer.id
    await db.commit()
    response=await async_client.patch(url,headers=actor,json={'action':'accept','version':1})
    assert response.status_code in (404,409)
    assert (await async_client.get(url,headers=headers)).json()['status']=='requested'
    assert (await async_client.patch(url,headers=headers,json={'action':'cancel','version':1})).status_code==200


@pytest.mark.parametrize('payload',[{'proposed_at':'2020-01-01T00:00:00Z'},{'proposed_at':'2099-01-01T00:00:00Z'}, {'proposed_at':'2030-01-01T00:00:00'}, {'proposed_at':time(),'buyer_id':'forged'}, {'proposed_at':'bad'}])
async def test_dates_and_session_identity_are_validated(db,async_client,payload):
    listing,_,_=await home(db);_,headers=await person(db,'buyer')
    assert (await async_client.post(f'/api/v1/listings/{listing.id}/viewing-requests',headers=headers,json=payload)).status_code==422


async def test_issue_queue_is_private_audited_and_never_changes_visibility(db,async_client):
    listing,_,owner=await home(db);buyer,headers=await person(db,'buyer');admin,admin_headers=await person(db,'admin',True)
    _,other=await person(db,'other')
    item=await issue(async_client,listing,headers)
    assert (await async_client.post(f'/api/v1/listings/{listing.id}/issue-reports',headers=headers,
        json={'category':'price','description':'Duplicate price report details'})).status_code==409
    for private_headers in (headers,auth(owner),other):
        assert (await async_client.get('/api/v1/admin/listing-issue-reports',headers=private_headers)).status_code==403
        assert (await async_client.patch('/api/v1/admin/listing-issue-reports/'+item['id'],headers=private_headers,
            json={'status':'resolved','reason':'Review done','version':1})).status_code==403
    assert (await async_client.get('/api/v1/listing-issue-reports',headers=auth(owner))).json()['items']==[]
    queue=(await async_client.get('/api/v1/admin/listing-issue-reports',headers=admin_headers)).json()
    assert queue['items'][0]['description']=='PRIVATE reported price discrepancy'
    reviewed=await async_client.patch('/api/v1/admin/listing-issue-reports/'+item['id'],headers=admin_headers,
        json={'status':'resolved','reason':'PRIVATE admin review reason','version':1})
    assert reviewed.status_code==200 and reviewed.json()['reviewed_by']==admin.id
    mine=(await async_client.get('/api/v1/listing-issue-reports',headers=headers)).json()
    assert mine['items'][0]['status']=='resolved' and 'review_note' not in mine['items'][0]
    assert 'PRIVATE admin' not in str(mine)
    await db.refresh(listing);await db.refresh(await db.get(ListingPublication,listing.id))
    assert listing.status==ListingStatus.ACTIVE and (await db.get(ListingPublication,listing.id)).consent_verified
    assert (await async_client.get('/api/listings')).json()['total']==1
    audit=(await db.scalars(select(AuditLog).where(AuditLog.action.like('listing.issue%')))).all()
    assert 'PRIVATE' not in str([row.metadata_info for row in audit])
    stale=await async_client.patch('/api/v1/admin/listing-issue-reports/'+item['id'],headers=admin_headers,
        json={'status':'dismissed','reason':'Other reason','version':1})
    assert stale.status_code==409


async def test_anonymous_is_rejected_and_query_validation(db,async_client):
    listing,_,_=await home(db);_,headers=await person(db,'buyer')
    for path in ['/api/v1/viewing-requests','/api/v1/listing-issue-reports','/api/v1/admin/listing-issue-reports']:
        assert (await async_client.get(path)).status_code==401
    for endpoint in ('viewing-requests','issue-reports'):
        assert (await async_client.post(f'/api/v1/listings/{listing.id}/{endpoint}',json={})).status_code==401
    for path in ['/api/v1/viewing-requests?page=0','/api/v1/viewing-requests?scope=all','/api/v1/listing-issue-reports?limit=51']:
        assert (await async_client.get(path,headers=headers)).status_code==422


async def test_audit_failure_rolls_back_intake(db,async_client,monkeypatch):
    from app.api.v1 import listing_requests
    listing,_,_=await home(db);_,headers=await person(db,'buyer')
    async def failed(*a,**kw):raise HTTPException(503,'Audit unavailable')
    monkeypatch.setattr(listing_requests,'log_audit_event',failed)
    res=await async_client.post(f'/api/v1/listings/{listing.id}/issue-reports',headers=headers,
        json={'category':'other','description':'Sensitive private report'})
    assert res.status_code==503
    assert await db.scalar(select(func.count()).select_from(ListingIssueReport))==0


async def test_private_export_and_erasure_include_new_records(db,async_client):
    from app.services.privacy import build_export_payload, erase_account
    listing,_,owner=await home(db);buyer,headers=await person(db,'buyer')
    await viewing(async_client,listing,headers);report=await issue(async_client,listing,headers)
    payload,_=await build_export_payload(db,buyer)
    assert len(payload['sections']['viewing_requests_as_buyer'])==1
    assert payload['sections']['listing_issue_reports'][0]['description']=='PRIVATE reported price discrepancy'
    owner_payload,_=await build_export_payload(db,owner)
    assert owner_payload['sections']['listing_issue_reports']==[]
    assert len(owner_payload['sections']['viewing_requests_as_manager'])==1
    await erase_account(db,buyer);await db.commit()
    assert await db.scalar(select(func.count()).select_from(ViewingRequest))==0
    row=await db.get(ListingIssueReport,report['id'])
    await db.refresh(row)
    assert row.description=='' and row.status=='dismissed' and row.active_slot is None


async def test_owner_erasure_cancels_unfinished_viewing_agreements(db,async_client):
    from app.services.privacy import erase_account
    listing,_,owner=await home(db);_,headers=await person(db,'buyer')
    item=await viewing(async_client,listing,headers)
    await erase_account(db,owner);await db.commit()
    response=await async_client.get('/api/v1/viewing-requests/'+item['id'],headers=headers)
    assert response.status_code==200 and response.json()['status']=='cancelled'


async def test_report_input_reviewer_identity_and_self_review_are_protected(db,async_client):
    listing,_,_=await home(db);admin,headers=await person(db,'admin',True)
    for invalid in [dict(category='other',description='short'),dict(category='unknown',description='Long enough text'),
                    dict(category='price',description='Long enough text',reporter_id='forged')]:
        assert (await async_client.post(f'/api/v1/listings/{listing.id}/issue-reports',headers=headers,json=invalid)).status_code==422
    report=await issue(async_client,listing,headers)
    response=await async_client.patch('/api/v1/admin/listing-issue-reports/'+report['id'],headers=headers,
        json={'status':'dismissed','reason':'Cannot review own','version':1})
    assert response.status_code==403
    _,other_admin=await person(db,'other-admin',True)
    response=await async_client.patch('/api/v1/admin/listing-issue-reports/'+report['id'],headers=other_admin,
        json={'status':'resolved','reason':'Private note','version':1,'reviewed_by':admin.id})
    assert response.status_code==422


async def test_pagination_and_closed_report_can_be_reported_again(db,async_client):
    listing,_,_=await home(db);_,headers=await person(db,'buyer');_,admin=await person(db,'admin',True)
    for i,category in enumerate(['price','photos','other']):
        res=await async_client.post(f'/api/v1/listings/{listing.id}/issue-reports',headers=headers,
            json={'category':category,'description':f'Private discrepancy {i}'})
        assert res.status_code==201
    first=(await async_client.get('/api/v1/listing-issue-reports?limit=2',headers=headers)).json()
    second=(await async_client.get('/api/v1/listing-issue-reports?limit=2&page=2',headers=headers)).json()
    assert first['total']==3 and len(first['items'])==2 and len(second['items'])==1
    assert not set(row['id'] for row in first['items']) & set(row['id'] for row in second['items'])
    item=first['items'][0]
    assert (await async_client.patch('/api/v1/admin/listing-issue-reports/'+item['id'],headers=admin,
        json={'status':'dismissed','reason':'Review completed','version':1})).status_code==200
    res=await async_client.post(f'/api/v1/listings/{listing.id}/issue-reports',headers=headers,
        json={'category':item['category'],'description':'A different later observation'})
    assert res.status_code==201


async def test_failed_audit_rolls_back_a_viewing_agreement(db,async_client,monkeypatch):
    from app.api.v1 import listing_requests
    listing,_,owner=await home(db);_,headers=await person(db,'buyer')
    item=await viewing(async_client,listing,headers)
    async def failed(*a,**kw):raise HTTPException(503,'Audit unavailable')
    monkeypatch.setattr(listing_requests,'log_audit_event',failed)
    response=await async_client.patch('/api/v1/viewing-requests/'+item['id'],headers=auth(owner),json={'action':'accept','version':1})
    assert response.status_code==503
    record=(await async_client.get('/api/v1/viewing-requests/'+item['id'],headers=headers)).json()
    assert record['status']=='requested' and record['version']==1 and record['confirmed_at'] is None


async def test_viewing_pagination_and_expired_proposal_are_honest(db,async_client):
    listing,_,owner=await home(db)
    for i in range(3):
        _,headers=await person(db,'buyer'+str(i));await viewing(async_client,listing,headers)
    first=(await async_client.get('/api/v1/viewing-requests?scope=incoming&limit=2',headers=auth(owner))).json()
    second=(await async_client.get('/api/v1/viewing-requests?scope=incoming&limit=2&page=2',headers=auth(owner))).json()
    assert first['total']==3 and len(first['items'])==2 and len(second['items'])==1
    assert not set(row['id'] for row in first['items']) & set(row['id'] for row in second['items'])
    item=first['items'][0];record=await db.get(ViewingRequest,item['id'])
    record.proposed_at=datetime.now(timezone.utc)-timedelta(minutes=1);await db.commit()
    response=await async_client.patch('/api/v1/viewing-requests/'+item['id'],headers=auth(owner),json={'action':'accept','version':1})
    assert response.status_code==409
    assert not (await async_client.get('/api/v1/viewing-requests/'+item['id'],headers=auth(owner))).json()['can_accept']


async def test_demo_mode_and_action_identity_cannot_be_bypassed(db,async_client,monkeypatch):
    from app.core.config import settings
    listing,_,owner=await home(db);buyer,headers=await person(db,'buyer')
    item=await viewing(async_client,listing,headers);url='/api/v1/viewing-requests/'+item['id']
    for payload in [{'action':'accept','version':1,'proposed_by':owner.id},
                    {'action':'propose','version':1}, {'action':'accept','version':0},
                    {'action':'accept','version':1,'proposed_at':time()}, {'action':'book','version':1}]:
        assert (await async_client.patch(url,headers=auth(owner),json=payload)).status_code==422
    assert (await async_client.patch(url,headers=headers,json={'action':'decline','version':1})).status_code==409
    monkeypatch.setattr(settings,'DEMO_MODE',True)
    assert (await async_client.patch(url,headers=auth(owner),json={'action':'accept','version':1})).status_code==409
    assert (await async_client.post(f'/api/v1/listings/{listing.id}/issue-reports',headers=headers,
        json={'category':'other','description':'Private issue description'})).status_code==404


async def test_owner_and_agent_are_one_side_and_cannot_accept_each_others_proposals(db,async_client):
    listing,_,owner=await home(db);_,buyer=await person(db,'buyer');agent,agent_headers=await person(db,'agent')
    listing.agent_id=agent.id;await db.commit()
    item=await viewing(async_client,listing,buyer);url='/api/v1/viewing-requests/'+item['id']
    assert (await async_client.patch(url,headers=auth(owner),json={'action':'propose','version':1,'proposed_at':time(3)})).status_code==200
    assert not (await async_client.get(url,headers=agent_headers)).json()['can_accept']
    assert (await async_client.patch(url,headers=agent_headers,json={'action':'accept','version':2})).status_code==409
    assert (await async_client.patch(url,headers=agent_headers,json={'action':'propose','version':2,'proposed_at':time(4)})).status_code==200
    assert not (await async_client.get(url,headers=auth(owner))).json()['can_accept']
    assert (await async_client.patch(url,headers=auth(owner),json={'action':'accept','version':3})).status_code==409
    assert (await async_client.get(url,headers=buyer)).json()['can_accept']
    response=await async_client.patch(url,headers=buyer,json={'action':'accept','version':3})
    assert response.status_code==200 and response.json()['status']=='confirmed'

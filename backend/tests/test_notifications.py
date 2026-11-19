"""In-app events are private, transactional and independent of external mail."""
import pytest
from sqlalchemy import select,func
from tests.test_listing_requests import person, db, viewing, auth
from tests.test_public_listings import home
from app.models.notifications import AppNotification
from app.models.models import AuditLog
from app.services.notifications import notify

pytestmark=pytest.mark.asyncio

async def test_viewing_notifies_only_other_parties_and_read_is_scoped(db,async_client):
    listing,_,owner=await home(db)
    buyer,headers=await person(db,'notificationbuyer')
    _,stranger=await person(db,'notificationstranger')
    await viewing(async_client,listing,headers)
    inbox=(await async_client.get('/api/v1/notifications',headers=auth(owner))).json()
    assert inbox['unread_count']==1 and inbox['total']==1 and inbox['email_enabled'] is False
    item=inbox['items'][0]
    assert item['target_tab']=='listing-requests' and 'buyer_id' not in item
    assert (await async_client.get('/api/v1/notifications',headers=headers)).json()['total']==0
    assert (await async_client.get('/api/v1/notifications',headers=stranger)).json()['total']==0
    url='/api/v1/notifications/'+item['id']+'/read'
    assert (await async_client.patch(url,headers=stranger)).status_code==404
    assert (await async_client.patch(url)).status_code==401
    assert (await async_client.patch(url,headers=auth(owner))).json()['read_at']
    assert (await async_client.patch(url,headers=auth(owner))).status_code==200
    assert (await async_client.get('/api/v1/notifications',headers=auth(owner))).json()['unread_count']==0
    assert (await db.execute(select(func.count()).select_from(AuditLog).where(AuditLog.action=='notification.read'))).scalar()==1

async def test_rollback_erased_actor_and_pagination(db,async_client):
    from app.services.privacy import erase_account
    user,headers=await person(db,'inboxowner'); erased,_=await person(db,'erasedrecipient')
    from datetime import datetime,timezone
    erased.erased_at=datetime.now(timezone.utc);await db.commit()
    await notify(db,[user.id,erased.id],None,'rollback','Private event','owner-intake')
    await db.flush();await db.rollback()
    assert (await db.execute(select(func.count()).select_from(AppNotification))).scalar()==0
    await db.refresh(user)
    for i in range(21): await notify(db,[user.id],None,'event-'+str(i),'Private update','owner-intake')
    await db.commit()
    first=(await async_client.get('/api/v1/notifications',headers=headers)).json()
    second=(await async_client.get('/api/v1/notifications?page=2',headers=headers)).json()
    assert len(first['items'])==20 and len(second['items'])==1 and first['unread_count']==21
    assert (await async_client.get('/api/v1/notifications?page=0',headers=headers)).status_code==422
    await erase_account(db,user);await db.commit()
    assert (await db.execute(select(func.count()).select_from(AppNotification))).scalar()==0

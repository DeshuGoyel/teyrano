"""Private onboarding end-to-end API tests, no inventory is seeded."""
import pytest
from sqlalchemy import select, func
from app.models.property import Listing, Property, VerificationEvent
from app.models.models import AuditLog
from app.models.owner_intake import OwnerIntake
from tests.test_listing_requests import person, db
from tests.test_property_photos import _image_bytes

pytestmark = pytest.mark.asyncio
PAYLOAD = {'provider_role':'owner','title':'Owner supplied home','country':'IN','city':'Pune','property_type':'apartment','asking_price':1000000,'currency':'INR'}

async def files(client, url, headers):
    for version, purpose, name, content, mime in [(1,'photo','room.jpg',_image_bytes(),'image/jpeg'),(2,'permission','permission.pdf',b'%PDF-1.4 synthetic permission','application/pdf')]:
        response=await client.post(url+'/files',headers=headers,data={'version':str(version),'purpose':purpose,'rights_confirmed':'true'},files={'file':(name,content,mime)})
        assert response.status_code==201,response.text
        assert 'storage_path' not in response.text
    return response.json()

async def test_save_without_permission_submit_review_never_publishes(db, async_client):
    user, headers = await person(db,'provider')
    _, admin = await person(db,'reviewer',True)
    res=await async_client.post('/api/v1/owner-intakes',headers=headers,json=PAYLOAD)
    assert res.status_code==201,res.text
    item=res.json(); assert item['status']=='draft' and item['rights_asserted_at'] is None
    assert item['details']['availability']=='unknown'
    url='/api/v1/owner-intakes/'+item['id']
    assert (await async_client.post(url+'/submit',headers=headers,json={'version':1,'rights_confirmed':False})).status_code==422
    assert (await async_client.post(url+'/submit',headers=headers,json={'version':1,'rights_confirmed':True})).status_code==409
    await files(async_client,url,headers)
    res=await async_client.post(url+'/submit',headers=headers,json={'version':3,'rights_confirmed':True})
    assert res.status_code==200 and res.json()['status']=='submitted'
    assert (await async_client.patch(url,headers=headers,json={**PAYLOAD,'version':4})).status_code==409
    queue=await async_client.get('/api/v1/admin/owner-intakes',headers=admin)
    assert [i['id'] for i in queue.json()]==[item['id']]
    res=await async_client.patch('/api/v1/admin/owner-intakes/'+item['id'],headers=admin,json={'version':4,'decision':'approved','note':'Application details reviewed; evidence still needed'})
    assert res.status_code==200 and res.json()['status']=='approved'
    for model in (Listing,Property,VerificationEvent):
        assert (await db.execute(select(func.count()).select_from(model))).scalar()==0
    assert (await async_client.get('/api/listings')).json()['items']==[]
    assert (await db.execute(select(func.count()).select_from(AuditLog).where(AuditLog.entity=='owner_intake'))).scalar()==5

async def test_cross_account_hidden_admin_gate_and_stale_edit(db,async_client):
    _, first=await person(db,'first'); _, second=await person(db,'second')
    item=(await async_client.post('/api/v1/owner-intakes',headers=first,json=PAYLOAD)).json()
    url='/api/v1/owner-intakes/'+item['id']
    assert (await async_client.get('/api/v1/owner-intakes',headers=second)).json()==[]
    assert (await async_client.patch(url,headers=second,json={**PAYLOAD,'version':1})).status_code==404
    assert (await async_client.get('/api/v1/admin/owner-intakes',headers=first)).status_code==403
    assert (await async_client.get('/api/v1/owner-intakes')).status_code==401
    assert (await async_client.patch(url,headers=first,json={**PAYLOAD,'version':1,'title':'Updated home'})).status_code==200
    assert (await async_client.patch(url,headers=first,json={**PAYLOAD,'version':1})).status_code==409
    assert (await async_client.post('/api/v1/owner-intakes',headers=first,json={**PAYLOAD,'user_id':'forged'})).status_code==422

async def test_changes_requested_reassertion_self_review_and_privacy(db,async_client):
    from app.services.privacy import build_export_payload, erase_account
    user, headers=await person(db,'adminowner',True); _, reviewer=await person(db,'otheradmin',True)
    item=(await async_client.post('/api/v1/owner-intakes',headers=headers,json=PAYLOAD)).json()
    url='/api/v1/owner-intakes/'+item['id']
    await files(async_client,url,headers)
    await async_client.post(url+'/submit',headers=headers,json={'version':3,'rights_confirmed':True})
    reviewurl='/api/v1/admin/owner-intakes/'+item['id']
    payload={'version':4,'decision':'changes_requested','note':'Provide actual property facts'}
    assert (await async_client.patch(reviewurl,headers=headers,json=payload)).status_code==403
    assert (await async_client.patch(reviewurl,headers=reviewer,json=payload)).status_code==200
    assert (await async_client.patch(url,headers=headers,json={**PAYLOAD,'version':5})).json()['rights_asserted_at'] is None
    export,_=await build_export_payload(db,user)
    assert 'owner_intakes' in str(export)
    await erase_account(db,user); await db.commit()
    assert (await db.execute(select(func.count()).select_from(OwnerIntake))).scalar()==0

async def test_private_files_owner_admin_only_invalid_upload_and_stale(db,async_client):
    _, headers=await person(db,'filesowner'); _, stranger=await person(db,'stranger'); _, admin=await person(db,'fileadmin',True)
    item=(await async_client.post('/api/v1/owner-intakes',headers=headers,json=PAYLOAD)).json()
    url='/api/v1/owner-intakes/'+item['id']
    item=await files(async_client,url,headers)
    file_id=item['files'][0]['id']; endpoint=url+'/files/'+file_id
    assert (await async_client.get(endpoint,headers=stranger)).status_code==404
    assert (await async_client.get(endpoint)).status_code==401
    owner=await async_client.get(endpoint,headers=headers)
    assert owner.status_code==200 and owner.headers['cache-control']=='no-store'
    assert owner.headers['content-disposition'].startswith('attachment')
    assert (await async_client.get(endpoint,headers=admin)).content==owner.content
    bad=await async_client.post(url+'/files',headers=headers,data={'version':'3','purpose':'photo','rights_confirmed':'false'},files={'file':('bad.jpg',b'invalid','image/jpeg')})
    assert bad.status_code==400
    bad=await async_client.post(url+'/files',headers=headers,data={'version':'3','purpose':'photo','rights_confirmed':'true'},files={'file':('bad.jpg',b'invalid','image/jpeg')})
    assert bad.status_code==400
    stale=await async_client.post(url+'/files',headers=headers,data={'version':'1','purpose':'photo','rights_confirmed':'true'},files={'file':('room.jpg',_image_bytes(),'image/jpeg')})
    assert stale.status_code==409

async def test_provider_failure_returns_503_without_local_fallback_or_attached_file(db,async_client,monkeypatch):
    from pathlib import Path
    from app.core.config import settings
    from app.services import supabase_storage as remote
    _,headers=await person(db,'storagefailure')
    item=(await async_client.post('/api/v1/owner-intakes',headers=headers,json=PAYLOAD)).json()
    monkeypatch.setattr(settings,'STORAGE_BACKEND','supabase')
    monkeypatch.setattr(settings,'SUPABASE_URL','https://synthetic.supabase.co')
    monkeypatch.setattr(settings,'SUPABASE_STORAGE_BUCKET','private-test')
    monkeypatch.setattr(settings,'SUPABASE_SERVICE_ROLE_KEY','synthetic-server-secret')
    def fail(*args,**kwargs): raise remote.StorageUnavailable('Provider private error')
    monkeypatch.setattr(remote,'put',fail)
    response=await async_client.post('/api/v1/owner-intakes/'+item['id']+'/files',headers=headers,
        data={'version':'1','purpose':'permission','rights_confirmed':'true'},files={'file':('evidence.pdf',b'%PDF-1.4 synthetic','application/pdf')})
    assert response.status_code==503 and 'Provider private error' not in response.text
    items=(await async_client.get('/api/v1/owner-intakes',headers=headers)).json()
    assert items[0]['files']==[] and items[0]['version']==1
    assert not list(Path(settings.LOCAL_STORAGE_DIR).iterdir())

"""Private, audited applications. No listing or verification is created here."""
import asyncio
import uuid
from datetime import datetime, timezone
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.rbac import get_current_user, require_platform_admin, log_audit_event
from app.models.models import User
from app.models.owner_intake import OwnerIntake
from app.models.property import PropertyType
from app.services import storage
from app.services.notifications import notify, administrators
from app.services.property_photos import process_property_photo, PropertyPhotoInvalid, PropertyPhotoTooLarge

router = APIRouter(tags=['Owner onboarding'])

class Details(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    provider_role: Literal['owner','agent']
    title: str = Field(min_length=3, max_length=255)
    country: str = Field(pattern=r'^[A-Z]{2}$')
    city: str = Field(min_length=1, max_length=255)
    property_type: PropertyType
    asking_price: float = Field(gt=0, allow_inf_nan=False)
    currency: str = Field(pattern=r'^[A-Z]{3}$')
    description: str = Field(default='', max_length=4000)
    availability: Literal['unknown','available','unavailable'] = 'unknown'

    @field_validator('title', 'city')
    @classmethod
    def clean(cls, value):
        if not value.strip(): raise ValueError('A non-empty value is required')
        return value

class Change(Details):
    version: int = Field(ge=1)

class Submit(BaseModel):
    model_config = ConfigDict(extra='forbid')
    version: int = Field(ge=1)
    rights_confirmed: Literal[True]

class Review(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    version: int = Field(ge=1)
    decision: Literal['approved','changes_requested','rejected']
    note: str = Field(min_length=3, max_length=2000)

class PrivateFile(BaseModel):
    id: str
    purpose: Literal["photo", "permission"]
    size: int

class Item(BaseModel):
    id: str
    details: Details
    files: list[PrivateFile]
    status: str
    version: int
    rights_asserted_at: datetime | None
    review_note: str | None
    created_at: datetime
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)

async def own(db, identifier, user):
    record = (await db.execute(select(OwnerIntake).where(OwnerIntake.id == identifier, OwnerIntake.user_id == user.id))).scalar_one_or_none()
    if not record: raise HTTPException(404, 'Onboarding draft not found')
    return record

async def change(db, record, version, values, user, action):
    values.update(version=OwnerIntake.version+1, updated_at=datetime.now(timezone.utc))
    result = await db.execute(update(OwnerIntake).where(OwnerIntake.id==record.id,
        OwnerIntake.version==version, OwnerIntake.status==record.status).values(**values).execution_options(synchronize_session=False))
    if result.rowcount != 1: raise HTTPException(409, 'Draft changed. Refresh before retrying.')
    if action == 'owner_intake.submitted':
        await notify(db,await administrators(db),user.id,f'intake:{record.id}:{version+1}','An onboarding application awaits review','owner-intake')
    elif action == 'owner_intake.reviewed':
        await notify(db,[record.user_id],user.id,f'intake:{record.id}:{version+1}','Your onboarding application has a review update','owner-intake')
    await log_audit_event(db, user.id, action, 'owner_intake', {'id':record.id,'version':version+1})
    await db.refresh(record)
    return record

@router.post('/owner-intakes', response_model=Item, status_code=201)
async def create(payload: Details, user: User=Depends(get_current_user), db: AsyncSession=Depends(get_db)):
    record=OwnerIntake(user_id=user.id, details=payload.model_dump(mode='json'))
    db.add(record); await db.flush()
    await log_audit_event(db, user.id, 'owner_intake.created', 'owner_intake', {'id':record.id})
    return record

@router.get('/owner-intakes', response_model=list[Item])
async def mine(page: int=Query(1, ge=1), user: User=Depends(get_current_user), db: AsyncSession=Depends(get_db)):
    return (await db.execute(select(OwnerIntake).where(OwnerIntake.user_id==user.id).order_by(OwnerIntake.created_at.desc(),OwnerIntake.id).offset((page-1)*20).limit(20))).scalars().all()

@router.patch('/owner-intakes/{identifier}', response_model=Item)
async def edit(identifier: str, payload: Change, user: User=Depends(get_current_user), db: AsyncSession=Depends(get_db)):
    record=await own(db,identifier,user)
    if record.status not in ('draft','changes_requested'): raise HTTPException(409,'Only drafts or requested changes can be edited')
    return await change(db,record,payload.version,{'details':payload.model_dump(mode='json',exclude={'version'}),'status':'draft','rights_asserted_at':None,'review_note':None,'reviewed_by':None},user,'owner_intake.updated')

@router.post('/owner-intakes/{identifier}/submit', response_model=Item)
async def submit(identifier: str, payload: Submit, user: User=Depends(get_current_user), db: AsyncSession=Depends(get_db)):
    record=await own(db,identifier,user)
    if record.status not in ('draft','changes_requested'): raise HTTPException(409,'This application is not open for submission')
    if not {'photo','permission'}.issubset({f['purpose'] for f in record.files}):
        raise HTTPException(409,'Add a property photo and private permission evidence before submission')
    return await change(db,record,payload.version,{'status':'submitted','rights_asserted_at':datetime.now(timezone.utc),'review_note':None,'reviewed_by':None},user,'owner_intake.submitted')

@router.get('/admin/owner-intakes', response_model=list[Item])
async def queue(page: int=Query(1,ge=1), user: User=Depends(require_platform_admin), db: AsyncSession=Depends(get_db)):
    return (await db.execute(select(OwnerIntake).where(OwnerIntake.status=='submitted').order_by(OwnerIntake.updated_at,OwnerIntake.id).offset((page-1)*20).limit(20))).scalars().all()

@router.patch('/admin/owner-intakes/{identifier}', response_model=Item)
async def review(identifier: str, payload: Review, user: User=Depends(require_platform_admin), db: AsyncSession=Depends(get_db)):
    record=await db.get(OwnerIntake,identifier)
    if not record: raise HTTPException(404,'Application not found')
    if record.user_id==user.id: raise HTTPException(403,'Another administrator must review your application')
    if record.status!='submitted': raise HTTPException(409,'Application is not awaiting review')
    return await change(db,record,payload.version,{'status':payload.decision,'review_note':payload.note,'reviewed_by':user.id},user,'owner_intake.reviewed')


@router.post('/owner-intakes/{identifier}/files', response_model=Item, status_code=201)
async def upload(identifier: str, file: UploadFile=File(...), purpose: Literal['photo','permission']=Form(...),
                 version: int=Form(...,ge=1), rights_confirmed: bool=Form(...),
                 user: User=Depends(get_current_user), db: AsyncSession=Depends(get_db)):
    if not rights_confirmed: raise HTTPException(400,'Permission to upload these files must be confirmed')
    record=await own(db,identifier,user)
    if record.status not in ('draft','changes_requested'): raise HTTPException(409,'Application is locked for review')
    if record.version!=version: raise HTTPException(409,'Draft changed. Refresh before retrying.')
    if len(record.files)>=10: raise HTTPException(400,'Maximum ten private files per application')
    content=await file.read(8*1024*1024+1)
    if not content or len(content)>8*1024*1024: raise HTTPException(400,'Choose a non-empty file up to 8 MiB')
    if purpose=='permission' and content.startswith(b'%PDF-'):
        ext='pdf'
    else:
        try:
            processed=await asyncio.to_thread(process_property_photo,content,file.content_type)
            ext=processed.original_extension.lstrip('.')
        except (PropertyPhotoInvalid, PropertyPhotoTooLarge):
            raise HTTPException(400,'Choose a JPEG, PNG or WebP image; permission evidence can also be PDF') from None
    file_id=str(uuid.uuid4())
    ref=await asyncio.to_thread(storage.store_document,content,file_id,ext)
    entry={'id':file_id,'purpose':purpose,'size':len(content),'storage_path':ref}
    try:
        return await change(db,record,version,{'files':[*record.files,entry],'status':'draft','rights_asserted_at':None},user,'owner_intake.file_uploaded')
    except Exception:
        await db.rollback()
        await asyncio.to_thread(storage.delete_document,ref)
        raise

@router.get('/owner-intakes/{identifier}/files/{file_id}')
async def download(identifier: str, file_id: str, user: User=Depends(get_current_user), db: AsyncSession=Depends(get_db)):
    record=await db.get(OwnerIntake,identifier)
    if not record or (record.user_id!=user.id and not user.is_admin): raise HTTPException(404,'Private file not found')
    entry=next((f for f in record.files if f['id']==file_id),None)
    if not entry: raise HTTPException(404,'Private file not found')
    content=await asyncio.to_thread(storage.read_document,entry['storage_path'])
    if content is None: raise HTTPException(404,'Private file not found')
    return Response(content,media_type='application/octet-stream',headers={
        'Content-Disposition': 'attachment; filename="private-onboarding-file"',
        'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox; default-src 'none'"})

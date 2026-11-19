"""Account-scoped inbox; no external email or SMS is dispatched."""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.core.rbac import get_current_user, log_audit_event
from app.models.models import User
from app.models.notifications import AppNotification
router=APIRouter(tags=['Notifications'])

class NotificationItem(BaseModel):
    model_config=ConfigDict(from_attributes=True)
    id: str
    title: str
    target_tab: str
    created_at: datetime
    read_at: datetime | None

class NotificationPage(BaseModel):
    items: list[NotificationItem]
    page: int
    total: int
    unread_count: int
    email_enabled: bool=False

@router.get('/notifications',response_model=NotificationPage)
async def inbox(page: int=Query(1,ge=1),user: User=Depends(get_current_user),db: AsyncSession=Depends(get_db)):
    own=AppNotification.user_id==user.id
    total=(await db.execute(select(func.count()).select_from(AppNotification).where(own))).scalar_one()
    unread=(await db.execute(select(func.count()).select_from(AppNotification).where(own,AppNotification.read_at.is_(None)))).scalar_one()
    items=(await db.execute(select(AppNotification).where(own).order_by(AppNotification.created_at.desc(),AppNotification.id).offset((page-1)*20).limit(20))).scalars().all()
    return NotificationPage(items=items,page=page,total=total,unread_count=unread)

@router.patch('/notifications/{identifier}/read',response_model=NotificationItem)
async def mark_read(identifier: str,user: User=Depends(get_current_user),db: AsyncSession=Depends(get_db)):
    item=(await db.execute(select(AppNotification).where(AppNotification.id==identifier,AppNotification.user_id==user.id))).scalar_one_or_none()
    if not item: raise HTTPException(404,'Notification not found')
    if item.read_at is None:
        result=await db.execute(update(AppNotification).where(AppNotification.id==identifier,AppNotification.user_id==user.id,AppNotification.read_at.is_(None)).values(read_at=datetime.now(timezone.utc)).execution_options(synchronize_session=False))
        if result.rowcount:
            await log_audit_event(db,user.id,'notification.read','notification',{'id':item.id})
        await db.refresh(item)
    return item

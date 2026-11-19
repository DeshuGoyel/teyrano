"""Add notifications in the caller's transaction; audit commit persists both."""
from sqlalchemy import select
from app.models.models import User
from app.models.notifications import AppNotification

async def administrators(db):
    return (await db.execute(select(User.id).where(User.is_admin.is_(True),User.erased_at.is_(None)))).scalars().all()

async def notify(db, recipients, actor, event_key, title, target_tab):
    ids={identifier for identifier in recipients if identifier and identifier!=actor}
    if not ids: return
    active=(await db.execute(select(User.id).where(User.id.in_(ids),User.erased_at.is_(None)))).scalars().all()
    for identifier in active:
        db.add(AppNotification(user_id=identifier,event_key=event_key,title=title,target_tab=target_tab))

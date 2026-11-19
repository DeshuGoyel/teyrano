"""Private notifications; delivery means an in-app record, not external messaging."""
from sqlalchemy import Column, String, DateTime, ForeignKey, UniqueConstraint
from app.core.database import Base
from app.models.property import generate_uuid, utc_now

class AppNotification(Base):
    __tablename__='app_notifications'
    __table_args__=(UniqueConstraint('user_id','event_key',name='uq_app_notification_event'),)
    id=Column(String(36),primary_key=True,default=generate_uuid)
    user_id=Column(String(36),ForeignKey('users.id',ondelete='CASCADE'),nullable=False,index=True)
    event_key=Column(String(160),nullable=False)
    title=Column(String(160),nullable=False)
    target_tab=Column(String(40),nullable=False)
    created_at=Column(DateTime(timezone=True),default=utc_now,nullable=False)
    read_at=Column(DateTime(timezone=True),nullable=True)

"""Private transactional notifications, with default-deny hosted access."""
from alembic import op
import sqlalchemy as sa
revision='030_app_notifications'
down_revision='029_owner_intake'
branch_labels=None
depends_on=None

def upgrade():
    op.create_table('app_notifications',
        sa.Column('id',sa.String(36),primary_key=True),
        sa.Column('user_id',sa.String(36),sa.ForeignKey('users.id',ondelete='CASCADE'),nullable=False),
        sa.Column('event_key',sa.String(160),nullable=False),
        sa.Column('title',sa.String(160),nullable=False),
        sa.Column('target_tab',sa.String(40),nullable=False),
        sa.Column('created_at',sa.DateTime(timezone=True),nullable=False),
        sa.Column('read_at',sa.DateTime(timezone=True)),
        sa.UniqueConstraint('user_id','event_key',name='uq_app_notification_event'))
    op.create_index('ix_app_notifications_user_id','app_notifications',['user_id'])
    if op.get_bind().dialect.name=='postgresql':
        op.execute('ALTER TABLE app_notifications ENABLE ROW LEVEL SECURITY')

def downgrade():
    op.drop_index('ix_app_notifications_user_id',table_name='app_notifications')
    op.drop_table('app_notifications')

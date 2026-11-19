"""Private owner/agent onboarding; approval never publishes inventory."""
from alembic import op
import sqlalchemy as sa
revision = '029_owner_intake'
down_revision = '028_private_photo_storage'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table('owner_intakes',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('user_id', sa.String(36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('details', sa.JSON(), nullable=False),
        sa.Column('files', sa.JSON(), nullable=False),
        sa.Column('status', sa.String(24), nullable=False),
        sa.Column('version', sa.Integer(), nullable=False),
        sa.Column('rights_asserted_at', sa.DateTime(timezone=True)),
        sa.Column('review_note', sa.String(2000)),
        sa.Column('reviewed_by', sa.String(36), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status in ('draft','submitted','changes_requested','approved','rejected')", name='ck_owner_intake_status'))
    op.create_index('ix_owner_intakes_user_id', 'owner_intakes', ['user_id'])
    if op.get_bind().dialect.name == 'postgresql':
        op.execute('ALTER TABLE owner_intakes ENABLE ROW LEVEL SECURITY')

def downgrade():
    op.drop_index('ix_owner_intakes_user_id', table_name='owner_intakes')
    op.drop_table('owner_intakes')

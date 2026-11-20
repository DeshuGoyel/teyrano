"""Private viewing agreement requests and listing issue reports.

Revision ID: 027_listing_requests
Revises: 026_merge_branch_histories
"""
from alembic import op
import sqlalchemy as sa
revision = '027_listing_requests'
down_revision = '026_merge_branch_histories'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table('viewing_agreements',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('listing_id', sa.String(36), sa.ForeignKey('listings.id', ondelete='CASCADE'), nullable=False),
        sa.Column('buyer_id', sa.String(36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('proposed_by', sa.String(36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('proposed_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('status', sa.String(20), nullable=False),
        sa.Column('active_slot', sa.String(8)), sa.Column('version', sa.Integer, nullable=False),
        sa.Column('confirmed_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint('listing_id', 'buyer_id', 'active_slot', name='uq_viewing_agreement_open'),
        sa.CheckConstraint("status IN ('requested','proposed','confirmed','declined','cancelled')", name='ck_viewing_agreement_status'),
        sa.CheckConstraint("(status IN ('requested','proposed','confirmed') AND active_slot IS NOT NULL AND active_slot = 'open') OR (status IN ('declined','cancelled') AND active_slot IS NULL)", name='ck_viewing_agreement_slot'),
        sa.CheckConstraint('version >= 1', name='ck_viewing_agreement_version'))
    for column in ('listing_id', 'buyer_id'):
        op.create_index('ix_viewing_agreements_' + column, 'viewing_agreements', [column])
    op.create_table('listing_issue_reports',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('listing_id', sa.String(36), sa.ForeignKey('listings.id', ondelete='CASCADE'), nullable=False),
        sa.Column('reporter_id', sa.String(36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('category', sa.String(24), nullable=False), sa.Column('description', sa.String(2000), nullable=False),
        sa.Column('status', sa.String(20), nullable=False), sa.Column('active_slot', sa.String(8)),
        sa.Column('version', sa.Integer, nullable=False),
        sa.Column('reviewed_by', sa.String(36), sa.ForeignKey('users.id', ondelete='SET NULL')),
        sa.Column('review_note', sa.String(1000)), sa.Column('reviewed_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint('listing_id', 'reporter_id', 'category', 'active_slot', name='uq_issue_open'),
        sa.CheckConstraint("category IN ('price','photos','availability','misleading_details','other')", name='ck_issue_category'),
        sa.CheckConstraint("status IN ('open','reviewing','resolved','dismissed')", name='ck_issue_status'),
        sa.CheckConstraint("(status IN ('open','reviewing') AND active_slot IS NOT NULL AND active_slot = 'open') OR (status IN ('resolved','dismissed') AND active_slot IS NULL)", name='ck_issue_slot'),
        sa.CheckConstraint('version >= 1', name='ck_issue_version'))
    for column in ('listing_id', 'reporter_id', 'status'):
        op.create_index('ix_listing_issue_reports_' + column, 'listing_issue_reports', [column])

    if op.get_bind().dialect.name == 'postgresql':
        # The backend/migration role owns these tables. Other database/API roles
        # receive no row policy: private records are default-deny at that boundary.
        op.execute('ALTER TABLE viewing_agreements ENABLE ROW LEVEL SECURITY')
        op.execute('ALTER TABLE listing_issue_reports ENABLE ROW LEVEL SECURITY')


def downgrade():
    op.drop_table('listing_issue_reports')
    op.drop_table('viewing_agreements')

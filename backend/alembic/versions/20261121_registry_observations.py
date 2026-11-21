"""Registry price observations recorded per property by a workspace.

Revision ID: 031_registry_observations
Revises: 030_payment_plans
"""
from alembic import op
import sqlalchemy as sa

revision = '031_registry_observations'
down_revision = '030_payment_plans'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table('registry_observations',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('property_id', sa.String(36), sa.ForeignKey('properties.id', ondelete='CASCADE'), nullable=False),
        sa.Column('workspace_id', sa.String(36), sa.ForeignKey('workspaces.id', ondelete='CASCADE'), nullable=False),
        sa.Column('recorded_by_user_id', sa.String(36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('observed_price', sa.Numeric(18, 2), nullable=False),
        sa.Column('currency', sa.String(10), nullable=False),
        sa.Column('observed_on', sa.Date(), nullable=False),
        sa.Column('source', sa.String(200), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint('observed_price > 0', name='ck_registry_obs_price_positive'))
    op.create_index('ix_registry_observations_property_id', 'registry_observations', ['property_id'])
    op.create_index('ix_registry_observations_workspace_id', 'registry_observations', ['workspace_id'])
    op.create_index('ix_registry_observations_recorded_by_user_id', 'registry_observations', ['recorded_by_user_id'])

def downgrade():
    op.drop_table('registry_observations')

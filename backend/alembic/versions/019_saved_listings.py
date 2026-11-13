"""Saved listings (S07): the ``saved_listings`` table.

Allows authenticated buyers/workspace members to bookmark and track listings
with optional private notes. Enforces user and workspace boundary isolation.

Revision ID: 019_saved_listings
Revises: 018_agent_applications
Create Date: 2026-11-07 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '019_saved_listings'
down_revision = '018_agent_applications'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'saved_listings',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('workspace_id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('listing_id', sa.String(length=36), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['workspace_id'], ['workspaces.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['listing_id'], ['listings.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('workspace_id', 'user_id', 'listing_id', name='uq_saved_listing_user_workspace'),
    )
    op.create_index('ix_saved_listings_workspace_id', 'saved_listings', ['workspace_id'])
    op.create_index('ix_saved_listings_user_id', 'saved_listings', ['user_id'])
    op.create_index('ix_saved_listings_listing_id', 'saved_listings', ['listing_id'])


def downgrade() -> None:
    op.drop_index('ix_saved_listings_listing_id', table_name='saved_listings')
    op.drop_index('ix_saved_listings_user_id', table_name='saved_listings')
    op.drop_index('ix_saved_listings_workspace_id', table_name='saved_listings')
    op.drop_table('saved_listings')

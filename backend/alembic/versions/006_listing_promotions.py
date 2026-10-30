"""Listing bid-to-promote columns

Adds a paid-placement signal to listings: a seller bid plus its active window.
Public search ranks higher active bids above organic results ("AI Safety"-free,
pure ordering). The bid amount is never returned publicly — only a derived
is_promoted badge.

Revision ID: 006_listing_promotions
Revises: 005_agent_actions
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '006_listing_promotions'
down_revision = '005_agent_actions'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        'listings',
        sa.Column('promotion_bid', sa.Float(), nullable=False, server_default='0'),
    )
    op.add_column(
        'listings',
        sa.Column('promotion_currency', sa.String(length=10), nullable=False, server_default='USD'),
    )
    op.add_column(
        'listings',
        sa.Column('promotion_expires_at', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('listings', 'promotion_expires_at')
    op.drop_column('listings', 'promotion_currency')
    op.drop_column('listings', 'promotion_bid')

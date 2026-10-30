"""Escrow hold table (authenticated, workspace-scoped payments)

Replaces the unauthenticated in-memory ESCROW_LEDGER with a persisted,
tenancy-bound record. Each hold carries buyer PII and gates a financial state
transition, so it is scoped to a workspace and only platform admins may
release/refund.

Revision ID: 007_escrow_holds
Revises: 006_listing_promotions
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '007_escrow_holds'
down_revision = '006_listing_promotions'
branch_labels = None
depends_on = None


escrow_status = sa.Enum(
    "LOCKED", "RELEASED", "REFUNDED",
    name="escrowstatus",
)


def upgrade() -> None:
    op.create_table(
        'escrow_holds',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('deal_id', sa.String(length=120), nullable=False),
        sa.Column('property_id', sa.String(length=120), nullable=True),
        sa.Column('buyer_id', sa.String(length=36), nullable=False),
        sa.Column('workspace_id', sa.String(length=36), nullable=False),
        sa.Column('amount', sa.Float(), nullable=False),
        sa.Column('currency', sa.String(length=10), nullable=False),
        sa.Column('status', escrow_status, nullable=False),
        sa.Column('escrow_partner', sa.String(length=255), nullable=True),
        sa.Column('reference_id', sa.String(length=120), nullable=False),
        sa.Column('payment_verified', sa.Boolean(), nullable=False),
        sa.Column('payment_id', sa.String(length=255), nullable=True),
        sa.Column('conditions', sa.JSON(), nullable=False),
        sa.Column('released_by', sa.String(length=36), nullable=True),
        sa.Column('release_reason', sa.Text(), nullable=True),
        sa.Column('refund_reason', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['buyer_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['workspace_id'], ['workspaces.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['released_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_escrow_holds_deal_id', 'escrow_holds', ['deal_id'], unique=True)
    op.create_index('ix_escrow_holds_workspace_id', 'escrow_holds', ['workspace_id'])


def downgrade() -> None:
    op.drop_index('ix_escrow_holds_workspace_id', table_name='escrow_holds')
    op.drop_index('ix_escrow_holds_deal_id', table_name='escrow_holds')
    op.drop_table('escrow_holds')
    escrow_status.drop(op.get_bind(), checkfirst=True)

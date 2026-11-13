"""Escrow milestones (S09): the ``deal_escrow_milestones`` table.

Authoritative tracking for licensed escrow partner milestones (deposit_initiated,
partner_kyc_approved, funds_in_partner_vault, title_transfer_executed, disbursed).
Enforces non-custodial partner attestation under Hard Rule #1.

Revision ID: 020_escrow_milestones
Revises: 019_saved_listings
Create Date: 2026-11-13 15:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '020_escrow_milestones'
down_revision = '019_saved_listings'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'deal_escrow_milestones',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('deal_room_id', sa.String(length=36), nullable=False),
        sa.Column('milestone_key', sa.String(length=50), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=30), nullable=False, server_default='pending'),
        sa.Column('partner_name', sa.String(length=255), nullable=True),
        sa.Column('partner_license', sa.String(length=100), nullable=True),
        sa.Column('partner_reference', sa.String(length=255), nullable=True),
        sa.Column('attested_by_role', sa.String(length=100), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_by_user_id', sa.String(length=36), nullable=True),
        sa.Column('order_index', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['deal_room_id'], ['deal_rooms.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['completed_by_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('deal_room_id', 'milestone_key', name='uq_deal_escrow_milestone'),
    )
    op.create_index('ix_deal_escrow_milestones_deal_room_id', 'deal_escrow_milestones', ['deal_room_id'])
    op.create_index('ix_deal_escrow_milestones_milestone_key', 'deal_escrow_milestones', ['milestone_key'])


def downgrade() -> None:
    op.drop_index('ix_deal_escrow_milestones_milestone_key', table_name='deal_escrow_milestones')
    op.drop_index('ix_deal_escrow_milestones_deal_room_id', table_name='deal_escrow_milestones')
    op.drop_table('deal_escrow_milestones')

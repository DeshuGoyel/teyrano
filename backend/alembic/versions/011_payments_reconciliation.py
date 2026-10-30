"""Escrow gateway linkage for webhook reconciliation

Revision ID: 011_payments_reconciliation
Revises: 010_password_reset
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '011_payments_reconciliation'
down_revision = '010_password_reset'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('escrow_holds', sa.Column('gateway', sa.String(length=32), nullable=True))
    op.add_column('escrow_holds', sa.Column('gateway_order_id', sa.String(length=120), nullable=True))
    op.create_index('ix_escrow_holds_gateway_order_id', 'escrow_holds', ['gateway_order_id'])


def downgrade() -> None:
    op.drop_index('ix_escrow_holds_gateway_order_id', table_name='escrow_holds')
    op.drop_column('escrow_holds', 'gateway_order_id')
    op.drop_column('escrow_holds', 'gateway')

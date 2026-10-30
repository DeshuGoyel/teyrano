"""Wallet + transaction ledger (promotion monetization)

Adds a prepaid, workspace-scoped credit ``Wallet`` and an append-only
``WalletTransaction`` ledger. Paid listing promotion now consumes credits from
this wallet, so monetization has a real, auditable balance instead of a
side-effect-free bid write. Keyed by workspace (unique) to keep tenants isolated.

Revision ID: 009_wallet
Revises: 008_verification_records
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '009_wallet'
down_revision = '008_verification_records'
branch_labels = None
depends_on = None


wallet_txn_kind = sa.Enum(
    "CREDIT", "DEBIT",
    name="wallettransactionkind",
)


def upgrade() -> None:
    op.create_table(
        'wallets',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('workspace_id', sa.String(length=36), nullable=False),
        sa.Column('balance', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['workspace_id'], ['workspaces.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_wallets_workspace_id', 'wallets', ['workspace_id'], unique=True)

    op.create_table(
        'wallet_transactions',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('workspace_id', sa.String(length=36), nullable=False),
        sa.Column('wallet_id', sa.String(length=36), nullable=False),
        sa.Column('kind', wallet_txn_kind, nullable=False),
        sa.Column('amount', sa.Integer(), nullable=False),
        sa.Column('balance_after', sa.Integer(), nullable=False),
        sa.Column('reason', sa.String(length=255), nullable=False),
        sa.Column('reference_type', sa.String(length=60), nullable=True),
        sa.Column('reference_id', sa.String(length=120), nullable=True),
        sa.Column('created_by', sa.String(length=36), nullable=True),
        sa.Column('metadata', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['workspace_id'], ['workspaces.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['wallet_id'], ['wallets.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_wallet_transactions_workspace_id', 'wallet_transactions', ['workspace_id'])
    op.create_index('ix_wallet_transactions_wallet_id', 'wallet_transactions', ['wallet_id'])


def downgrade() -> None:
    op.drop_index('ix_wallet_transactions_wallet_id', table_name='wallet_transactions')
    op.drop_index('ix_wallet_transactions_workspace_id', table_name='wallet_transactions')
    op.drop_table('wallet_transactions')
    op.drop_index('ix_wallets_workspace_id', table_name='wallets')
    op.drop_table('wallets')
    wallet_txn_kind.drop(op.get_bind(), checkfirst=True)

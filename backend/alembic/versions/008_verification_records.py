"""Verification records table (authenticated, workspace-scoped evidence vault)

Replaces the unauthenticated in-memory VERIFICATION_STORE that shipped with a
fabricated all-passed seed record. Each property now has one persisted ledger,
bound to the workspace that owns it, that starts with zero passed badges and is
only advanced by an authenticated auditor whose identity is stamped on the row.

Revision ID: 008_verification_records
Revises: 007_escrow_holds
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '008_verification_records'
down_revision = '007_escrow_holds'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'verification_records',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('property_id', sa.String(length=36), nullable=False),
        sa.Column('workspace_id', sa.String(length=36), nullable=False),
        sa.Column('property_title', sa.String(length=500), nullable=True),
        sa.Column('city', sa.String(length=255), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('checks', sa.JSON(), nullable=False),
        sa.Column('documents', sa.JSON(), nullable=False),
        sa.Column('created_by', sa.String(length=36), nullable=True),
        sa.Column('updated_by', sa.String(length=36), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['property_id'], ['properties.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['workspace_id'], ['workspaces.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['updated_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_verification_records_property_id', 'verification_records', ['property_id'], unique=True)
    op.create_index('ix_verification_records_workspace_id', 'verification_records', ['workspace_id'])


def downgrade() -> None:
    op.drop_index('ix_verification_records_workspace_id', table_name='verification_records')
    op.drop_index('ix_verification_records_property_id', table_name='verification_records')
    op.drop_table('verification_records')

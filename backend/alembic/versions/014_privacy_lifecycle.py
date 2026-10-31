"""Privacy lifecycle: data-export jobs, deletion requests, account tombstone.

S21 needs three things the schema did not have:

- ``export_jobs`` - a record that a portability request was served, where the
  file went and when it expires (the payload is not stored in the row);
- ``deletion_requests`` - the grace-period record that makes "your account is
  erased after N days, and you can cancel until then" enforceable;
- ``users.erased_at`` - the erasure marker. Erasure overwrites the identity
  columns and keeps the row as a tombstone, because listings, deal rooms and
  escrow holds reference it from the *counterparty* side; deleting the row would
  destroy records that belong to two people and that financial law requires
  keeping. The flag is also the session kill - ``get_current_user`` refuses an
  account whose ``erased_at`` is set, so a token minted before erasure cannot
  outlive it by the JWT's remaining lifetime.

Both new tables are keyed by user with ON DELETE CASCADE, so if the tombstone is
ever hard-deleted, its export receipts and deletion records go with it.

Revision ID: 014_privacy_lifecycle
Revises: 013_audit_chain
Create Date: 2026-11-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '014_privacy_lifecycle'
down_revision = '013_audit_chain'
branch_labels = None
depends_on = None


export_job_status = sa.Enum("COMPLETED", "FAILED", name="exportjobstatus")
deletion_request_status = sa.Enum(
    "PENDING", "COMPLETED", "CANCELLED", name="deletionrequeststatus",
)


def upgrade() -> None:
    op.add_column('users', sa.Column('erased_at', sa.DateTime(timezone=True), nullable=True))

    op.create_table(
        'export_jobs',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('status', export_job_status, nullable=False),
        sa.Column('filename', sa.String(length=255), nullable=False),
        sa.Column('storage_path', sa.String(length=500), nullable=True),
        sa.Column('size_bytes', sa.Integer(), nullable=True),
        sa.Column('sections', sa.JSON(), nullable=True),
        sa.Column('error', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_export_jobs_user_id', 'export_jobs', ['user_id'])

    op.create_table(
        'deletion_requests',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('status', deletion_request_status, nullable=False),
        sa.Column('requested_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('eligible_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('cancelled_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('scope', sa.JSON(), nullable=True),
        sa.Column('reason', sa.String(length=500), nullable=True),
        sa.Column('ip', sa.String(length=45), nullable=True),
        sa.Column('executed_by', sa.String(length=36), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['executed_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_deletion_requests_user_id', 'deletion_requests', ['user_id'])


def downgrade() -> None:
    op.drop_index('ix_deletion_requests_user_id', table_name='deletion_requests')
    op.drop_table('deletion_requests')
    op.drop_index('ix_export_jobs_user_id', table_name='export_jobs')
    op.drop_table('export_jobs')
    op.drop_column('users', 'erased_at')
    deletion_request_status.drop(op.get_bind(), checkfirst=True)
    export_job_status.drop(op.get_bind(), checkfirst=True)

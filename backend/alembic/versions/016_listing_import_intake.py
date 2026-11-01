"""Consent-only listing intake (S25): the ``listing_imports`` table.

The bundle's own import CLI writes a file of listings taken from a site its operator
says they own, and tells the user those homes "import into Teyrano Pro as drafts with
0/7 checks". Nothing in the schema could record that sentence: there was no intake
endpoint and no consent row, so an import was indistinguishable from a hand-typed
listing. This revision gives the platform the one artefact that makes "consent-only,
from the owner's own site" a checkable claim instead of a policy page - who asserted
it, to which domain, when, and what the file contained.

Design notes, all deliberate:

- No ``status`` column. A batch is written inside one transaction, so the row's
  existence *is* the completed state; a refused file never creates a row and is
  recorded in the tamper-evident audit chain instead. ``queued``/``processing`` would
  describe a worker this build does not have (the same reasoning as ``export_jobs``).
- ``consent_asserted_by`` is the authenticated account, separate from
  ``source_agent_ref``, which is the free-text ``agent_id`` the file carried. The
  second is kept for traceability and never used to attribute a row - that is the
  cross-tenant forgery this table has to refuse.
- ``UNIQUE (owner_id, payload_sha256)`` makes a re-posted file a lookup, not a
  second copy of somebody's portfolio.

Revision ID: 016_listing_import_intake
Revises: 015_ai_chat_provenance
Create Date: 2026-11-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '016_listing_import_intake'
down_revision = '015_ai_chat_provenance'
branch_labels = None
depends_on = None


import_source_type = sa.Enum("AGENT_WEBSITE", "PUBLIC_RECORD", name="importsourcetype")


def upgrade() -> None:
    op.create_table(
        'listing_imports',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('owner_id', sa.String(length=36), nullable=False),
        sa.Column('source_url', sa.Text(), nullable=False),
        sa.Column('source_domain', sa.String(length=255), nullable=False),
        sa.Column('source_type', import_source_type, nullable=False),
        sa.Column('tool', sa.String(length=100), nullable=True),
        sa.Column('consent_basis', sa.String(length=50), nullable=False),
        sa.Column('consent_asserted_by', sa.String(length=36), nullable=True),
        sa.Column('consent_asserted_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('source_agent_ref', sa.String(length=255), nullable=True),
        sa.Column('payload_sha256', sa.String(length=64), nullable=False),
        sa.Column('items_received', sa.Integer(), nullable=False),
        sa.Column('items_imported', sa.Integer(), nullable=False),
        sa.Column('items_needs_fields', sa.Integer(), nullable=False),
        sa.Column('items_refused', sa.Integer(), nullable=False),
        sa.Column('report', sa.JSON(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(['owner_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['consent_asserted_by'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('owner_id', 'payload_sha256', name='uq_listing_imports_owner_payload'),
    )
    op.create_index('ix_listing_imports_owner_id', 'listing_imports', ['owner_id'])
    op.create_index('ix_listing_imports_source_domain', 'listing_imports', ['source_domain'])


def downgrade() -> None:
    op.drop_index('ix_listing_imports_source_domain', table_name='listing_imports')
    op.drop_index('ix_listing_imports_owner_id', table_name='listing_imports')
    op.drop_table('listing_imports')
    import_source_type.drop(op.get_bind(), checkfirst=True)

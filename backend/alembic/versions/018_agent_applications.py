"""Founding-seat applications (public funnel): the ``agent_applications`` table.

The marketing site invites brokers to claim one of the first fifty founding
seats, but until now that interest had nowhere honest to land: the form either
did nothing or, worse, could have been wired to fabricate a confirmation the
platform could not look up. This revision gives the funnel one real, auditable
row per application so the admin can see who asked, for which plan, and act on
it - and so the public form can truthfully say "received", because the row that
makes it received now exists.

Design notes, all deliberate:

- **Anonymous by construction.** There is no ``user_id`` foreign key. A person
  applying has not registered and may never do so; inventing an account, or
  pointing the row at one, would claim a relationship the system never had.
- **The honeypot never reaches the schema.** The public form carries a hidden
  ``website`` field for bots; it is validated away at the edge and is *not* a
  column here, so a spam submission is silently dropped rather than stored as
  if it were a real applicant.
- ``status`` starts at ``new`` and only a platform-admin write moves it; the
  column is plain text so the set of legal values is a single, readable
  application rule rather than a database enum an anonymous caller could
  reason about. ``email`` is indexed because duplicate-detection (one
  application per address per 24h) reads it on every submission.

Revision ID: 018_agent_applications
Revises: 017_import_provenance_link
Create Date: 2026-11-02 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '018_agent_applications'
down_revision = '017_import_provenance_link'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'agent_applications',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('full_name', sa.String(length=255), nullable=False),
        sa.Column('agency', sa.String(length=255), nullable=True),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('phone', sa.String(length=50), nullable=False),
        sa.Column('city', sa.String(length=120), nullable=False),
        sa.Column('country_code', sa.String(length=2), nullable=False),
        sa.Column('plan', sa.String(length=20), nullable=False),
        sa.Column('rera_id', sa.String(length=100), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_agent_applications_email', 'agent_applications', ['email'])


def downgrade() -> None:
    op.drop_index('ix_agent_applications_email', table_name='agent_applications')
    op.drop_table('agent_applications')

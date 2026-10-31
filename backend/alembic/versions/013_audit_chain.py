"""Hash-chain the audit trail so edits and deletions are detectable.

Adds ``prev_hash`` and ``hash`` to ``audit_logs``. Both are nullable: rows that
predate this revision carry NULL and are reported as "unchained" by
``verify_audit_chain`` rather than being retroactively hashed (that would claim
they were recorded under a chain that did not exist).

Rollback: ``alembic downgrade 012_message_provenance`` drops the columns; the
rows themselves are untouched and become plain (unchained) audit entries.

Revision ID: 013_audit_chain
Revises: 012_message_provenance
Create Date: 2026-10-31 00:00:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = '013_audit_chain'
down_revision = '012_message_provenance'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('audit_logs', sa.Column('prev_hash', sa.String(length=64), nullable=True))
    op.add_column('audit_logs', sa.Column('hash', sa.String(length=64), nullable=True))
    op.create_index('ix_audit_logs_hash', 'audit_logs', ['hash'], unique=False)
    # Postgres: the table is append-only for every role, so a compromised app
    # account cannot rewrite history. SQLite (dev/tests) has no grants, so the ORM
    # listener in app/core/audit.py enforces the same rule there.
    if op.get_bind().dialect.name == 'postgresql':
        op.execute("REVOKE UPDATE, DELETE ON audit_logs FROM PUBLIC")


def downgrade() -> None:
    if op.get_bind().dialect.name == 'postgresql':
        op.execute("GRANT UPDATE, DELETE ON audit_logs TO PUBLIC")
    op.drop_index('ix_audit_logs_hash', table_name='audit_logs')
    op.drop_column('audit_logs', 'hash')
    op.drop_column('audit_logs', 'prev_hash')

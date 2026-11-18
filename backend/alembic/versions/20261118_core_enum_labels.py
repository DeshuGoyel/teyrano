"""Align legacy PostgreSQL core enum labels with the existing ORM.

Renaming enum values preserves stored rows and their constraints. SQLite already
stores ORM names and has no PostgreSQL enum types to alter.

Revision ID: 025_core_enum_labels
Revises: 024_postgres_action_fk
"""
from alembic import op

revision = '025_core_enum_labels'
down_revision = '024_postgres_action_fk'
branch_labels = None
depends_on = None

LABELS = {
    'roleenum': ('owner', 'editor', 'viewer'),
    'documentstatus': ('pending', 'processing', 'indexed', 'failed'),
    'jobstatus': ('queued', 'in_progress', 'completed', 'failed'),
    'taskstatus': ('todo', 'in_progress', 'done'),
}


def rename(reverse=False):
    if op.get_bind().dialect.name != 'postgresql':
        return
    for name, labels in LABELS.items():
        for label in labels:
            before, after = (label.upper(), label) if reverse else (label, label.upper())
            # Names/labels are fixed constants, never values from user/config input.
            # Existing uppercase-only installations need no change. Mixed-case
            # conflicts fail transactionally rather than rewriting ambiguous data.
            op.execute(f"""DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM pg_enum
                           WHERE enumtypid = to_regtype('{name}') AND enumlabel = '{before}') THEN
                    ALTER TYPE {name} RENAME VALUE '{before}' TO '{after}';
                END IF;
            END $$;""")


def upgrade():
    rename()


def downgrade():
    rename(reverse=True)

"""Platform admin flag on users

Adds the cross-tenant is_admin boolean that gates the platform operations
endpoints (audit trail, job queues, usage stats). Defaults to false so every
existing account stays a normal user; only the BOOTSTRAP_ADMIN_EMAILS
allowlist promotes at registration.

Revision ID: 004_platform_admin
Revises: 003_auth_hardening
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '004_platform_admin'
down_revision = '003_auth_hardening'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        'users',
        sa.Column('is_admin', sa.Boolean(), nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_column('users', 'is_admin')

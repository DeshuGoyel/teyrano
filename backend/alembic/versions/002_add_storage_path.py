"""Add documents.storage_path

Revision ID: 002_add_storage_path
Revises: 001_initial_schema
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '002_add_storage_path'
down_revision = '001_initial_schema'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        'documents',
        sa.Column('storage_path', sa.String(length=500), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('documents', 'storage_path')

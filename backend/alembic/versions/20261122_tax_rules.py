"""Versioned jurisdiction tax rules (S06).

Revision ID: 20261122_tax_rules
Revises: 20261121_merge_closing_and_registry
Create Date: 2026-11-22
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261122_tax_rules"
down_revision: Union[str, Sequence[str], None] = "20261121_merge_closing_and_registry"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "tax_rules",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("country_code", sa.String(2), nullable=False),
        sa.Column("state_code", sa.String(16), nullable=True),
        sa.Column("charge_fields", sa.JSON(), nullable=False),
        sa.Column("source_citation", sa.String(500), nullable=False),
        sa.Column("source_url", sa.String(500), nullable=True),
        sa.Column("effective_from", sa.Date(), nullable=False),
        sa.Column("status", sa.String(20), nullable=False, server_default="draft"),
        sa.Column("created_by_user_id", sa.String(36), nullable=False),
        sa.Column("reviewed_by_user_id", sa.String(36), nullable=True),
        sa.Column("last_reviewed_on", sa.Date(), nullable=True),
        sa.Column("local_counsel_reviewed", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status IN ('draft', 'active', 'retired')", name="ck_tax_rules_status"),
    )
    op.create_index("ix_tax_rules_country_code", "tax_rules", ["country_code"])
    op.create_index("ix_tax_rules_state_code", "tax_rules", ["state_code"])
    op.create_index("ix_tax_rules_status", "tax_rules", ["status"])
    op.create_index("ix_tax_rules_created_by_user_id", "tax_rules", ["created_by_user_id"])


def downgrade() -> None:
    op.drop_table("tax_rules")

"""Cross-border tax treaty (DTAA) and foreign tax credit optimizer.

Revision ID: 20261122_dtaa_relief
Revises: 20261122_property_passport
Create Date: 2026-11-22
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261122_dtaa_relief"
down_revision: Union[str, Sequence[str], None] = "3648f1044b12"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "dtaa_relief_records"):
        op.create_table(
            "dtaa_relief_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                unique=True,
                index=True,
            ),
            sa.Column(
                "property_id",
                sa.String(length=36),
                sa.ForeignKey("properties.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("buyer_country", sa.String(length=10), nullable=False, server_default="AE"),
            sa.Column("property_country", sa.String(length=10), nullable=False, server_default="IN"),
            sa.Column("treaty_name", sa.String(length=200), nullable=False, server_default="India-UAE Double Tax Avoidance Agreement (DTAA)"),
            sa.Column("applicable_article", sa.String(length=100), nullable=False, server_default="Article 13 (Capital Gains) & Article 6 (Immovable Property)"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="draft"),
            sa.Column("domestic_tax_rate_pct", sa.Float(), nullable=False, server_default="20.0"),
            sa.Column("treaty_tax_rate_pct", sa.Float(), nullable=False, server_default="10.0"),
            sa.Column("effective_withholding_rate_pct", sa.Float(), nullable=False, server_default="10.0"),
            sa.Column("foreign_tax_credit_eligible", sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column("ftc_reporting_form", sa.String(length=100), nullable=False, server_default="IRS Form 1116 / Indian Form 67"),
            sa.Column("trc_reference_no", sa.String(length=100), nullable=True),
            sa.Column("trc_valid_until", sa.String(length=50), nullable=True),
            sa.Column("form_10f_acknowledged", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("tax_sparing_clause_active", sa.Boolean(), nullable=False, server_default=sa.true()),
            sa.Column("challan_reference_no", sa.String(length=100), nullable=True),
            sa.Column("challan_amount", sa.Float(), nullable=True),
            sa.Column("challan_date", sa.String(length=50), nullable=True),
            sa.Column("statutory_notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "dtaa_relief_records"):
        op.drop_table("dtaa_relief_records")

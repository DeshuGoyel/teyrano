"""Capital gains tax and repatriation records for cross-border exit desk.

Revision ID: 20261121_repatriation_desk
Revises: 20261121_asset_management
Create Date: 2026-11-21
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261121_repatriation_desk"
down_revision: Union[str, Sequence[str], None] = "20261121_asset_management"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "repatriation_records"):
        op.create_table(
            "repatriation_records",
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
            sa.Column(
                "owner_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="draft"),
            sa.Column("currency", sa.String(length=10), nullable=False, server_default="INR"),
            sa.Column("acquisition_date", sa.Date(), nullable=True),
            sa.Column("acquisition_cost", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("sale_date", sa.Date(), nullable=True),
            sa.Column("projected_sale_price", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("holding_period_months", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("is_long_term", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("estimated_capital_gain", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("applicable_tax_rate_pct", sa.Float(), nullable=False, server_default="12.5"),
            sa.Column("estimated_cgt_amount", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("section_195_tds_pct", sa.Float(), nullable=False, server_default="20.0"),
            sa.Column("form_15cb_ca_name", sa.String(length=200), nullable=True),
            sa.Column("form_15cb_udin", sa.String(length=50), nullable=True),
            sa.Column("form_15cb_cert_date", sa.Date(), nullable=True),
            sa.Column("form_15ca_ack_number", sa.String(length=100), nullable=True),
            sa.Column("form_15ca_filing_date", sa.Date(), nullable=True),
            sa.Column("ad_bank_name", sa.String(length=150), nullable=True),
            sa.Column("ad_bank_branch", sa.String(length=150), nullable=True),
            sa.Column("remittance_currency", sa.String(length=10), nullable=False, server_default="USD"),
            sa.Column("remittance_amount_fc", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("remittance_fx_rate", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "repatriation_records"):
        op.drop_table("repatriation_records")

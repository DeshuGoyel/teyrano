"""Rental asset records for post-closing tenancy and NRI rental yield desk.

Revision ID: 20261121_asset_management
Revises: 20261121_possession_handover
Create Date: 2026-11-21
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261121_asset_management"
down_revision: Union[str, Sequence[str], None] = "20261121_possession_handover"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "rental_asset_records"):
        op.create_table(
            "rental_asset_records",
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
            sa.Column("lease_status", sa.String(length=50), nullable=False, server_default="vacant"),
            sa.Column("tenant_name", sa.String(length=255), nullable=True),
            sa.Column("tenant_email", sa.String(length=255), nullable=True),
            sa.Column("lease_start_date", sa.DateTime(timezone=True), nullable=True),
            sa.Column("lease_end_date", sa.DateTime(timezone=True), nullable=True),
            sa.Column("annual_rent", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("currency", sa.String(length=10), nullable=False, server_default="AED"),
            sa.Column("security_deposit_amount", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("security_deposit_status", sa.String(length=50), nullable=False, server_default="held_in_escrow"),
            sa.Column("registration_authority_ref", sa.String(length=100), nullable=True),
            sa.Column("annual_hoa_maintenance", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("annual_property_insurance", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("property_management_fee", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("withholding_tax_pct", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("gross_yield_pct", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("net_yield_pct", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("net_annual_income", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "rental_asset_records"):
        op.drop_table("rental_asset_records")

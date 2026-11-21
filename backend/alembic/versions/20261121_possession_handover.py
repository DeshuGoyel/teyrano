"""Possession handovers and snag items for post-closing physical handover and utility transition.

Revision ID: 20261121_possession_handover
Revises: 20261121_closing_signatures
Create Date: 2026-11-21
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261121_possession_handover"
down_revision: Union[str, Sequence[str], None] = ("20261121_closing_signatures", "031_registry_observations")
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "possession_handovers"):
        op.create_table(
            "possession_handovers",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                unique=True,
                index=True,
            ),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="scheduled"),
            sa.Column("scheduled_date", sa.DateTime(timezone=True), nullable=True),
            sa.Column("possession_type", sa.String(length=50), nullable=False, server_default="vacant_possession"),
            sa.Column("electricity_meter_reading", sa.String(length=100), nullable=True),
            sa.Column("water_meter_reading", sa.String(length=100), nullable=True),
            sa.Column("gas_meter_reading", sa.String(length=100), nullable=True),
            sa.Column("utility_noc_status", sa.String(length=50), nullable=False, server_default="pending"),
            sa.Column("utility_noc_ref", sa.String(length=100), nullable=True),
            sa.Column("utility_cleared_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("keys_released_by_seller", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("keys_released_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("keys_acknowledged_by_buyer", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("keys_acknowledged_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("handover_token", sa.String(length=100), nullable=True),
            sa.Column("snag_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("snags_resolved_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("inspection_notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )

    if not _has_table(bind, "possession_snag_items"):
        op.create_table(
            "possession_snag_items",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "handover_id",
                sa.String(length=36),
                sa.ForeignKey("possession_handovers.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("title", sa.String(length=255), nullable=False),
            sa.Column("area_name", sa.String(length=100), nullable=False, server_default="General"),
            sa.Column("severity", sa.String(length=50), nullable=False, server_default="minor"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="open"),
            sa.Column("photo_url", sa.String(length=500), nullable=True),
            sa.Column("resolution_note", sa.Text(), nullable=True),
            sa.Column("reported_by", sa.String(length=36), nullable=False),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "possession_snag_items"):
        op.drop_table("possession_snag_items")
    if _has_table(bind, "possession_handovers"):
        op.drop_table("possession_handovers")

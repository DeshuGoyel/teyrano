"""Cross-border estate succession and will registration desk.

Revision ID: 20261121_estate_succession
Revises: 20261121_repatriation_desk
Create Date: 2026-11-21
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261121_estate_succession"
down_revision: Union[str, Sequence[str], None] = "20261121_repatriation_desk"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "estate_succession_records"):
        op.create_table(
            "estate_succession_records",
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
            sa.Column("jurisdiction", sa.String(length=50), nullable=False, server_default="AE_DIFC"),
            sa.Column("registry_authority", sa.String(length=150), nullable=False, server_default="DIFC Wills Service Centre"),
            sa.Column("will_registration_ref", sa.String(length=100), nullable=True),
            sa.Column("registration_date", sa.Date(), nullable=True),
            sa.Column("primary_beneficiary_name", sa.String(length=200), nullable=True),
            sa.Column("primary_beneficiary_relationship", sa.String(length=100), nullable=True),
            sa.Column("primary_beneficiary_allocation_pct", sa.Float(), nullable=False, server_default="100.0"),
            sa.Column("contingent_beneficiary_name", sa.String(length=200), nullable=True),
            sa.Column("contingent_beneficiary_allocation_pct", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("executor_name", sa.String(length=200), nullable=True),
            sa.Column("executor_contact", sa.String(length=200), nullable=True),
            sa.Column("custody_location", sa.String(length=255), nullable=True),
            sa.Column("witness_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("is_notarized", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "estate_succession_records"):
        op.drop_table("estate_succession_records")

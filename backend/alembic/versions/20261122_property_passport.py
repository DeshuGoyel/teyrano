"""Cross-border digital property passport and master transaction dossier.

Revision ID: 20261122_property_passport
Revises: 20261121_estate_succession
Create Date: 2026-11-22
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261122_property_passport"
down_revision: Union[str, Sequence[str], None] = "20261121_estate_succession"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "property_passport_records"):
        op.create_table(
            "property_passport_records",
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
            sa.Column("passport_number", sa.String(length=100), nullable=False, unique=True, index=True),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="draft"),
            sa.Column("jurisdiction", sa.String(length=50), nullable=False, server_default="AE_DIFC"),
            sa.Column("sha256_checksum", sa.String(length=64), nullable=False),
            sa.Column("generated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("issued_to_name", sa.String(length=200), nullable=False),
            sa.Column("issued_to_id", sa.String(length=36), nullable=False),
            sa.Column("title_deed_ref", sa.String(length=150), nullable=True),
            sa.Column("verification_score", sa.Integer(), nullable=False, server_default="100"),
            sa.Column("closing_deed_ref", sa.String(length=150), nullable=True),
            sa.Column("estamp_certificate_no", sa.String(length=150), nullable=True),
            sa.Column("possession_certificate_no", sa.String(length=150), nullable=True),
            sa.Column("rental_lease_ref", sa.String(length=150), nullable=True),
            sa.Column("tax_repatriation_ref", sa.String(length=150), nullable=True),
            sa.Column("will_registration_ref", sa.String(length=150), nullable=True),
            sa.Column("audit_events_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("custody_hash", sa.String(length=100), nullable=True),
            sa.Column("statutory_seal", sa.String(length=255), nullable=False, server_default="TEYRANO-IMMUTABLE-LEDGER-V1"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "property_passport_records"):
        op.drop_table("property_passport_records")

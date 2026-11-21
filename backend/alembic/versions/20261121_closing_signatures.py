"""Closing deed executions and signers for digital deed execution, e-stamp duty, and notary.

Revision ID: 20261121_closing_signatures
Revises: 5797b9d0ef6d
Create Date: 2026-11-21
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261121_closing_signatures"
down_revision: Union[str, Sequence[str], None] = "5797b9d0ef6d"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "closing_deed_executions"):
        op.create_table(
            "closing_deed_executions",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("deed_title", sa.String(length=255), nullable=False),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="draft"),
            sa.Column("envelope_id", sa.String(length=100), nullable=True),
            sa.Column("e_stamp_certificate_no", sa.String(length=100), nullable=True),
            sa.Column("stamp_duty_amount", sa.Float(), nullable=True),
            sa.Column("currency", sa.String(length=10), nullable=False, server_default="INR"),
            sa.Column("e_stamp_verified_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("e_stamp_challan_ref", sa.String(length=100), nullable=True),
            sa.Column("notary_session_id", sa.String(length=100), nullable=True),
            sa.Column("notary_name", sa.String(length=255), nullable=True),
            sa.Column("notary_license_no", sa.String(length=100), nullable=True),
            sa.Column("notary_status", sa.String(length=30), nullable=False, server_default="not_scheduled"),
            sa.Column("notary_attested_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("execution_notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )

    if not _has_table(bind, "closing_deed_signers"):
        op.create_table(
            "closing_deed_signers",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "execution_id",
                sa.String(length=36),
                sa.ForeignKey("closing_deed_executions.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("role", sa.String(length=50), nullable=False),
            sa.Column(
                "user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("signer_name", sa.String(length=255), nullable=False),
            sa.Column("signer_email", sa.String(length=255), nullable=False),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="pending"),
            sa.Column("signing_method", sa.String(length=50), nullable=True),
            sa.Column("signature_ref", sa.String(length=255), nullable=True),
            sa.Column("signed_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("ip_hash", sa.String(length=64), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "closing_deed_signers"):
        op.drop_table("closing_deed_signers")
    if _has_table(bind, "closing_deed_executions"):
        op.drop_table("closing_deed_executions")

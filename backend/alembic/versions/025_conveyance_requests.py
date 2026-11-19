"""Conveyance requests table for licensed partner title search and conveyancing.

Revision ID: 025_conveyance_requests
Revises: 024_buyer_tools_viewings_moderation
Create Date: 2026-11-19
"""
from alembic import op
import sqlalchemy as sa

revision = "025_conveyance_requests"
down_revision = "024_buyer_tools_viewings_moderation"
branch_labels = None
depends_on = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    if not _has_table(bind, "conveyance_requests"):
        op.create_table(
            "conveyance_requests",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "workspace_id",
                sa.String(length=36),
                sa.ForeignKey("workspaces.id", ondelete="CASCADE"),
                nullable=False,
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
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="SET NULL"),
                nullable=True,
                index=True,
            ),
            sa.Column(
                "requested_by",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("service_type", sa.String(length=50), nullable=False, server_default="title_search"),
            sa.Column("urgency", sa.String(length=20), nullable=False, server_default="standard"),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="requested"),
            sa.Column(
                "partner_name",
                sa.String(length=255),
                nullable=False,
                server_default="Teyrano Licensed Conveyancing Desk",
            ),
            sa.Column("partner_reference", sa.String(length=100), nullable=True),
            sa.Column("fee_amount", sa.Float(), nullable=False, server_default="9500.0"),
            sa.Column("currency", sa.String(length=10), nullable=False, server_default="INR"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("report_file_url", sa.Text(), nullable=True),
            sa.Column("report_summary", sa.Text(), nullable=True),
            sa.Column(
                "disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano coordinates with licensed conveyancers. Teyrano does not provide direct legal advice or guarantee clean title.",
            ),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "conveyance_requests"):
        op.drop_table("conveyance_requests")

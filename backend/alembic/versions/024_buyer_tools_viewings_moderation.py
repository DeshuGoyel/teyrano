"""Buyer tools, viewing requests, moderation reports, RERA and project intelligence.

Revision ID: 024_buyer_tools_viewings_moderation
Revises: 023_agent_actions_property_fk
Create Date: 2026-11-19
"""
from alembic import op
import sqlalchemy as sa

revision = "024_buyer_tools_viewings_moderation"
down_revision = "023_agent_actions_property_fk"
branch_labels = None
depends_on = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def _has_col(bind, table_name: str, col_name: str) -> bool:
    inspector = sa.inspect(bind)
    return any(c.get("name") == col_name for c in inspector.get_columns(table_name))


def upgrade() -> None:
    bind = op.get_bind()

    # 1. Properties RERA & Project Intelligence columns
    if _has_table(bind, "properties"):
        for col_name, col_type in [
            ("rera_authority", sa.String(length=100)),
            ("rera_verified_date", sa.String(length=50)),
            ("rera_verification_source", sa.String(length=255)),
            ("project_approvals", sa.JSON()),
            ("handover_timeline", sa.String(length=100)),
        ]:
            if not _has_col(bind, "properties", col_name):
                with op.batch_alter_table("properties") as batch_op:
                    batch_op.add_column(sa.Column(col_name, col_type, nullable=True))

    # 2. buyer_collections
    if not _has_table(bind, "buyer_collections"):
        op.create_table(
            "buyer_collections",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column("workspace_id", sa.String(length=36), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("name", sa.String(length=100), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("color", sa.String(length=20), nullable=False, server_default="emerald"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )

    # 3. saved_listings.collection_id
    if _has_table(bind, "saved_listings") and not _has_col(bind, "saved_listings", "collection_id"):
        with op.batch_alter_table("saved_listings") as batch_op:
            batch_op.add_column(
                sa.Column("collection_id", sa.String(length=36), sa.ForeignKey("buyer_collections.id", ondelete="SET NULL", name="fk_saved_listings_collection_id"), nullable=True)
            )

    # 4. property_briefs
    if not _has_table(bind, "property_briefs"):
        op.create_table(
            "property_briefs",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column("workspace_id", sa.String(length=36), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("listing_id", sa.String(length=36), sa.ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("created_by_user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
            sa.Column("agreed_price", sa.Float(), nullable=False),
            sa.Column("currency", sa.String(length=3), nullable=False, server_default="INR"),
            sa.Column("target_handover_date", sa.String(length=50), nullable=True),
            sa.Column("earnest_deposit_pct", sa.Float(), nullable=False, server_default="10.0"),
            sa.Column("included_inventory", sa.JSON(), nullable=False, server_default="[]"),
            sa.Column("maintenance_dues_cleared", sa.Boolean(), nullable=False, server_default=sa.text("0")),
            sa.Column("buyer_assumptions", sa.Text(), nullable=True),
            sa.Column("seller_notes", sa.Text(), nullable=True),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="draft"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )

    # 5. viewing_requests
    if not _has_table(bind, "viewing_requests"):
        op.create_table(
            "viewing_requests",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column("workspace_id", sa.String(length=36), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("listing_id", sa.String(length=36), sa.ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("buyer_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("host_user_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True),
            sa.Column("viewing_type", sa.String(length=20), nullable=False, server_default="in_person"),
            sa.Column("preferred_slot_1", sa.String(length=100), nullable=False),
            sa.Column("preferred_slot_2", sa.String(length=100), nullable=True),
            sa.Column("buyer_notes", sa.Text(), nullable=True),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="pending"),
            sa.Column("confirmed_slot", sa.String(length=100), nullable=True),
            sa.Column("host_response_notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        )

    # 6. listing_reports
    if not _has_table(bind, "listing_reports"):
        op.create_table(
            "listing_reports",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column("listing_id", sa.String(length=36), sa.ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("reporter_id", sa.String(length=36), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
            sa.Column("reason_category", sa.String(length=50), nullable=False),
            sa.Column("details", sa.Text(), nullable=False),
            sa.Column("status", sa.String(length=30), nullable=False, server_default="pending"),
            sa.Column("admin_notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
            sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "listing_reports"):
        op.drop_table("listing_reports")
    if _has_table(bind, "viewing_requests"):
        op.drop_table("viewing_requests")
    if _has_table(bind, "property_briefs"):
        op.drop_table("property_briefs")
    if _has_table(bind, "saved_listings") and _has_col(bind, "saved_listings", "collection_id"):
        with op.batch_alter_table("saved_listings") as batch_op:
            batch_op.drop_column("collection_id")
    if _has_table(bind, "buyer_collections"):
        op.drop_table("buyer_collections")
    if _has_table(bind, "properties"):
        with op.batch_alter_table("properties") as batch_op:
            for col in ["handover_timeline", "project_approvals", "rera_verification_source", "rera_verified_date", "rera_authority"]:
                if _has_col(bind, "properties", col):
                    batch_op.drop_column(col)

"""Fail-closed consent-only public listing publications.

Revision ID: 022_listing_publications
Revises: 021_google_oauth
"""
from alembic import op
import sqlalchemy as sa

revision = "022_listing_publications"
down_revision = "021_google_oauth"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "listing_publications",
        sa.Column("listing_id", sa.String(36), primary_key=True),
        sa.Column("consent_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("source", sa.String(20), nullable=False),
        sa.Column("approx_lat", sa.Float(), nullable=False),
        sa.Column("approx_lng", sa.Float(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("is_available", sa.Boolean(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.CheckConstraint("source IN ('agent-provided', 'owner-provided')", name="ck_publication_source"),
        sa.CheckConstraint("approx_lat BETWEEN -90 AND 90", name="ck_publication_lat"),
        sa.CheckConstraint("approx_lng BETWEEN -180 AND 180", name="ck_publication_lng"),
    )


def downgrade():
    op.drop_table("listing_publications")

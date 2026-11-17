"""Attribute operator consent decisions without inventing review history.

Revision ID: 023_publication_reviews
Revises: 022_listing_publications
"""
from alembic import op
import sqlalchemy as sa

revision = "023_publication_reviews"
down_revision = "022_listing_publications"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("listing_publications") as batch:
        batch.add_column(sa.Column("reviewed_by", sa.String(36), nullable=True))
        batch.add_column(sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True))
        batch.add_column(sa.Column("consent_reference", sa.String(500), nullable=True))
        batch.add_column(sa.Column("review_reason", sa.String(500), nullable=True))
        batch.create_foreign_key("fk_publication_reviewer", "users", ["reviewed_by"], ["id"], ondelete="SET NULL")


def downgrade():
    with op.batch_alter_table("listing_publications") as batch:
        batch.drop_constraint("fk_publication_reviewer", type_="foreignkey")
        for name in ("review_reason", "consent_reference", "reviewed_at", "reviewed_by"):
            batch.drop_column(name)

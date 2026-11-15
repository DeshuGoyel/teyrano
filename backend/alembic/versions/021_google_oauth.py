"""Optional Google OIDC identities and one-time login flows.

Revision ID: 021_google_oauth
Revises: 020_escrow_milestones
Create Date: 2026-11-15 09:45:00.000000
"""
from alembic import op
import sqlalchemy as sa

revision = "021_google_oauth"
down_revision = "020_escrow_milestones"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "oauth_identities",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("issuer", sa.String(length=255), nullable=False),
        sa.Column("subject", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("issuer", "subject", name="uq_oauth_identity_issuer_subject"),
        sa.UniqueConstraint("issuer", "user_id", name="uq_oauth_identity_issuer_user"),
    )
    op.create_index("ix_oauth_identities_user_id", "oauth_identities", ["user_id"])

    op.create_table(
        "oauth_login_transactions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("state_hash", sa.String(length=64), nullable=False),
        sa.Column("nonce_hash", sa.String(length=64), nullable=False),
        sa.Column("pkce_verifier", sa.String(length=128), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("consumed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("login_code_hash", sa.String(length=64), nullable=True),
        sa.Column("login_code_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("login_code_used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("user_id", sa.String(length=36), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("state_hash", name="uq_oauth_login_transactions_state_hash"),
        sa.UniqueConstraint("login_code_hash", name="uq_oauth_login_transactions_login_code_hash"),
    )
    op.create_index("ix_oauth_login_transactions_expires_at", "oauth_login_transactions", ["expires_at"])
    op.create_index("ix_oauth_login_transactions_user_id", "oauth_login_transactions", ["user_id"])


def downgrade() -> None:
    op.drop_index("ix_oauth_login_transactions_user_id", table_name="oauth_login_transactions")
    op.drop_index("ix_oauth_login_transactions_expires_at", table_name="oauth_login_transactions")
    op.drop_table("oauth_login_transactions")
    op.drop_index("ix_oauth_identities_user_id", table_name="oauth_identities")
    op.drop_table("oauth_identities")

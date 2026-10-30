"""Password reset: single-use token hash + expiry on users

Revision ID: 010_password_reset
Revises: 009_wallet
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '010_password_reset'
down_revision = '009_wallet'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column('users', sa.Column('password_reset_token_hash', sa.String(length=64), nullable=True))
    op.add_column('users', sa.Column('password_reset_expires_at', sa.DateTime(timezone=True), nullable=True))
    op.create_index(
        'ix_users_password_reset_token_hash', 'users', ['password_reset_token_hash'], unique=True
    )


def downgrade() -> None:
    op.drop_index('ix_users_password_reset_token_hash', table_name='users')
    op.drop_column('users', 'password_reset_expires_at')
    op.drop_column('users', 'password_reset_token_hash')

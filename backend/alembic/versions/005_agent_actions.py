"""AI agent approval-gated actions

Adds agent_actions: a persisted proposal the AI assistant records instead of
executing. Nothing runs until a human approves, which is the safety gate the
build guide calls for ("AI agent with approvals").

Revision ID: 005_agent_actions
Revises: 004_platform_admin
Create Date: 2026-10-30 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '005_agent_actions'
down_revision = '004_platform_admin'
branch_labels = None
depends_on = None


agent_action_status = sa.Enum(
    "PENDING", "APPROVED", "REJECTED", "EXECUTED", "FAILED",
    name="agentactionstatus",
)


def upgrade() -> None:
    op.create_table(
        'agent_actions',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('conversation_id', sa.String(length=36), nullable=True),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('workspace_id', sa.String(length=36), nullable=True),
        sa.Column('action_type', sa.String(length=50), nullable=False),
        sa.Column('payload', sa.JSON(), nullable=False),
        sa.Column('status', agent_action_status, nullable=False),
        sa.Column('result', sa.JSON(), nullable=True),
        sa.Column('error', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('decided_at', sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(['conversation_id'], ['ai_conversations.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['workspace_id'], ['workspaces.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index('ix_agent_actions_user_id', 'agent_actions', ['user_id'])


def downgrade() -> None:
    op.drop_index('ix_agent_actions_user_id', table_name='agent_actions')
    op.drop_table('agent_actions')
    agent_action_status.drop(op.get_bind(), checkfirst=True)

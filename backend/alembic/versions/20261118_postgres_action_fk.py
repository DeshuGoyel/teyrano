"""Finalize the historical PostgreSQL action/conversation foreign key.

Revision ID: 024_postgres_action_fk
Revises: 023_publication_reviews
"""
from alembic import context, op
import sqlalchemy as sa

revision = '024_postgres_action_fk'
down_revision = '023_publication_reviews'
branch_labels = None
depends_on = None
CONSTRAINT = 'fk_agent_actions_conversation_024'


def upgrade():
    bind = op.get_bind()
    if bind.dialect.name != 'postgresql':
        return  # SQLite already retained the original forward-reference constraint.
    if not context.is_offline_mode():
        foreign_keys = sa.inspect(bind).get_foreign_keys('agent_actions')
        if any(fk['constrained_columns'] == ['conversation_id']
               and fk['referred_table'] == 'ai_conversations'
               and fk['referred_columns'] == ['id'] for fk in foreign_keys):
            return  # Existing installed constraints/data remain untouched.
    op.create_foreign_key(CONSTRAINT, 'agent_actions', 'ai_conversations',
                          ['conversation_id'], ['id'], ondelete='SET NULL')


def downgrade():
    bind = op.get_bind()
    if bind.dialect.name != 'postgresql':
        return
    if context.is_offline_mode() or any(fk['name'] == CONSTRAINT
                                     for fk in sa.inspect(bind).get_foreign_keys('agent_actions')):
        op.drop_constraint(CONSTRAINT, 'agent_actions', type_='foreignkey')

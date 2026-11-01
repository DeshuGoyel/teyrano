"""AI chat provenance: was the assistant text produced by a model?

``/ai/chat`` answers from a keyword-matched template, but nothing in
``ai_conversation_messages`` recorded that, so a stored reply and a model
generation looked identical on reload. Revision 012 gave the RAG ``messages``
table these columns; the AI advisor table was missed, and the console could only
guess from the POST response - a badge derived from a response disappears on
reload, which is exactly how a canned paragraph starts reading as an AI answer.

``ai_generated`` is nullable on purpose: rows stored before this revision are
unknown, not false-by-inference, and must be labelled unknown in the UI.

Revision ID: 015_ai_chat_provenance
Revises: 014_privacy_lifecycle
Create Date: 2026-11-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '015_ai_chat_provenance'
down_revision = '014_privacy_lifecycle'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        'ai_conversation_messages',
        sa.Column('ai_generated', sa.Boolean(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('ai_conversation_messages', 'ai_generated')

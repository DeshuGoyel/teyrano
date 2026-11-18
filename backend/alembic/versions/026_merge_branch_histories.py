"""Join staging and imported master histories without changing historical revisions.

Revision ID: 026_merge_branch_histories
Revises: 025_core_enum_labels, 023_agent_actions_property_fk
"""
revision = '026_merge_branch_histories'
down_revision = ('025_core_enum_labels', '023_agent_actions_property_fk')
branch_labels = None
depends_on = None

def upgrade():
    pass

def downgrade():
    pass

"""Construction-linked payment plans and milestones.

Revision ID: 030_payment_plans
Revises: 5797b9d0ef6d
"""
from alembic import op
import sqlalchemy as sa
revision = '030_payment_plans'
down_revision = '5797b9d0ef6d'
branch_labels = None
depends_on = None

def upgrade():
    op.create_table('payment_plans',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('listing_id', sa.String(36), sa.ForeignKey('listings.id', ondelete='CASCADE'), nullable=False),
        sa.Column('created_by_user_id', sa.String(36), sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('workspace_id', sa.String(36), sa.ForeignKey('workspaces.id', ondelete='CASCADE'), nullable=False),
        sa.Column('total_price', sa.Numeric(18, 2), nullable=False),
        sa.Column('currency', sa.String(10), nullable=False),
        sa.Column('status', sa.String(20), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("status IN ('draft','active','completed','cancelled')", name='ck_payment_plan_status'),
        sa.CheckConstraint('total_price > 0', name='ck_payment_plan_price_positive'))
    op.create_index('ix_payment_plans_listing_id', 'payment_plans', ['listing_id'])
    op.create_index('ix_payment_plans_created_by_user_id', 'payment_plans', ['created_by_user_id'])
    op.create_index('ix_payment_plans_workspace_id', 'payment_plans', ['workspace_id'])
    op.create_table('payment_plan_milestones',
        sa.Column('id', sa.String(36), primary_key=True),
        sa.Column('plan_id', sa.String(36), sa.ForeignKey('payment_plans.id', ondelete='CASCADE'), nullable=False),
        sa.Column('sequence', sa.Integer(), nullable=False),
        sa.Column('label', sa.String(200), nullable=False),
        sa.Column('percentage', sa.Numeric(5, 2), nullable=False),
        sa.Column('due_date', sa.DateTime(timezone=True)),
        sa.Column('paid', sa.Integer(), nullable=False),
        sa.Column('paid_at', sa.DateTime(timezone=True)),
        sa.Column('created_at', sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint('sequence >= 1', name='ck_payment_milestone_sequence'),
        sa.CheckConstraint('percentage >= 0 AND percentage <= 100', name='ck_payment_milestone_pct'),
        sa.CheckConstraint('paid IN (0, 1)', name='ck_payment_milestone_paid'))
    op.create_index('ix_payment_plan_milestones_plan_id', 'payment_plan_milestones', ['plan_id'])
    if op.get_bind().dialect.name == 'postgresql':
        op.execute('ALTER TABLE payment_plans ENABLE ROW LEVEL SECURITY')

def downgrade():
    op.drop_table('payment_plan_milestones')
    op.drop_table('payment_plans')

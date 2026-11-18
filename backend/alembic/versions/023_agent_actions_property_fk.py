"""Defer agent_actions.target_property_id foreign key until after properties table exists.

Revision ID: 023_agent_actions_property_fk
Revises: 020_escrow_milestones
Create Date: 2026-11-16
"""
from alembic import op
import sqlalchemy as sa

revision = "023_agent_actions_property_fk"
down_revision = "020_escrow_milestones"
branch_labels = None
depends_on = None


def _has_fk(bind, table_name: str, fk_name: str) -> bool:
    inspector = sa.inspect(bind)
    for fk in inspector.get_foreign_keys(table_name):
        if fk.get("name") == fk_name or fk.get("referred_table") == "properties":
            return True
    return False


def _has_col(bind, table_name: str, col_name: str) -> bool:
    inspector = sa.inspect(bind)
    return any(c.get("name") == col_name for c in inspector.get_columns(table_name))


def upgrade() -> None:
    bind = op.get_bind()
    if _has_col(bind, "agent_actions", "target_property_id"):
        bind.execute(
            sa.text(
                """
                UPDATE agent_actions
                SET target_property_id = NULL
                WHERE target_property_id IS NOT NULL
                  AND target_property_id NOT IN (SELECT id FROM properties)
                """
            )
        )
        if not _has_fk(bind, "agent_actions", "fk_agent_actions_target_property_id_properties"):
            with op.batch_alter_table("agent_actions") as batch_op:
                batch_op.create_foreign_key(
                    "fk_agent_actions_target_property_id_properties",
                    "properties",
                    ["target_property_id"],
                    ["id"],
                    ondelete="SET NULL",
                )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_fk(bind, "agent_actions", "fk_agent_actions_target_property_id_properties"):
        with op.batch_alter_table("agent_actions") as batch_op:
            batch_op.drop_constraint(
                "fk_agent_actions_target_property_id_properties",
                type_="foreignkey",
            )

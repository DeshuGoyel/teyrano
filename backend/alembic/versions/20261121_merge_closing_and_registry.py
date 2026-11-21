"""Merge payment-plans/registry-observations branch with closing signatures.

Both 2026-11-21 revisions branched from 5797b9d0ef6d (the payment-plans one
indirectly through 030_payment_plans). This merge point restores a single head.
"""
from typing import Sequence, Union

revision: str = "20261121_merge_closing_and_registry"
down_revision: Union[str, Sequence[str], None] = (
    "031_registry_observations",
    "20261121_closing_signatures",
)
branch_labels = None
depends_on = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass

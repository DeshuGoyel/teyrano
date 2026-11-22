"""merge tax_rules and property_passport heads

Revision ID: 3648f1044b12
Revises: 20261122_property_passport, 20261122_tax_rules
Create Date: 2026-11-22 08:32:38.335193

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3648f1044b12'
down_revision: Union[str, Sequence[str], None] = ('20261122_property_passport', '20261122_tax_rules')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

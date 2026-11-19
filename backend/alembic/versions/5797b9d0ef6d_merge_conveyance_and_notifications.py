"""merge_conveyance_and_notifications

Revision ID: 5797b9d0ef6d
Revises: 025_conveyance_requests, 030_app_notifications
Create Date: 2026-11-19 17:17:37.775516

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5797b9d0ef6d'
down_revision: Union[str, Sequence[str], None] = ('025_conveyance_requests', '030_app_notifications')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

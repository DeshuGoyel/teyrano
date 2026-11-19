"""Persist private object references while retaining explicit legacy local photos.

Revision ID: 028_private_photo_storage
Revises: 027_listing_requests
"""
from alembic import op
import sqlalchemy as sa
revision = '028_private_photo_storage'
down_revision = '027_listing_requests'
branch_labels = None
depends_on = None

def upgrade():
    with op.batch_alter_table('property_media') as batch:
        batch.add_column(sa.Column('original_storage_path', sa.String(1024), nullable=True))
        batch.add_column(sa.Column('display_storage_path', sa.String(1024), nullable=True))

def downgrade():
    with op.batch_alter_table('property_media') as batch:
        batch.drop_column('display_storage_path')
        batch.drop_column('original_storage_path')

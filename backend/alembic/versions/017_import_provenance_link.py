"""Import provenance the reviewer can actually query (S12, the read half).

S25 gave the platform ``listing_imports`` - who asserted the right to push a file of
homes, against which domain, when. It did not give a home a pointer back to that
assertion: the only record of "this house came from that file" was inside the batch's
``report`` JSON, under ``items[].property_id``. That is a lookup nobody can do at queue
speed, and it means a reviewer deciding whether a DRAFT may go live cannot ask the
database which homes arrived by import and which somebody typed by hand.

So the link moves onto the row. ``properties.listing_import_id`` is nullable *by
design*: NULL is the answer "no assertion exists for this home", which is a fact a
reviewer needs to see, not a gap to paper over with a fabricated batch.

- ``ondelete='SET NULL'``: erasing an owner's account removes their import batches and
  (by ``properties.owner_id``'s own CASCADE) their homes. Where a batch row goes and the
  home stays - an admin deleting an intake record - the home keeps existing with its
  provenance cleared rather than being taken down by a side effect on a table that was
  never its owner.
- The model declares the foreign key, so a ``create_all()`` database has it. SQLite
  cannot ``ALTER TABLE ... ADD CONSTRAINT``, so on that dialect this revision adds the
  column and the index only; PostgreSQL/MySQL get the enforced constraint below. Dev and
  CI run on SQLite, which is exactly why the difference is written here instead of left
  implicit.

Revision ID: 017_import_provenance_link
Revises: 016_listing_import_intake
Create Date: 2026-11-01 00:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '017_import_provenance_link'
down_revision = '016_listing_import_intake'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        'properties',
        sa.Column('listing_import_id', sa.String(length=36), nullable=True),
    )
    op.create_index(
        op.f('ix_properties_listing_import_id'),
        'properties',
        ['listing_import_id'],
        unique=False,
    )
    if op.get_bind().dialect.name != "sqlite":
        op.create_foreign_key(
            'fk_properties_listing_import_id',
            'properties', 'listing_imports',
            ['listing_import_id'], ['id'], ondelete='SET NULL',
        )


def downgrade() -> None:
    if op.get_bind().dialect.name != "sqlite":
        op.drop_constraint('fk_properties_listing_import_id', 'properties', type_='foreignkey')
    op.drop_index(op.f('ix_properties_listing_import_id'), table_name='properties')
    op.drop_column('properties', 'listing_import_id')

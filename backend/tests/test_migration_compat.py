"""The compatibility hook must defer exactly one FK, never other constraints."""
from types import SimpleNamespace
import pytest
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.schema import CreateTable
from app.core.migration_compat import legacy_postgres_foreign_key_order


def table_with_references(name='agent_actions'):
    metadata = sa.MetaData()
    sa.Table('users', metadata, sa.Column('id', sa.String, primary_key=True))
    sa.Table('ai_conversations', metadata, sa.Column('id', sa.String, primary_key=True))
    return sa.Table(name, metadata, sa.Column('id', sa.String, primary_key=True),
                    sa.Column('user_id', sa.String, sa.ForeignKey('users.id', ondelete='CASCADE')),
                    sa.Column('conversation_id', sa.String, sa.ForeignKey('ai_conversations.id', ondelete='SET NULL')))


@pytest.mark.parametrize('dialect,name,deferred', [
    (postgresql.dialect(), 'agent_actions', True),
    (postgresql.dialect(), 'other_table', False),
    (sqlite.dialect(), 'agent_actions', False),
])
def test_only_historical_postgres_forward_reference_is_deferred(dialect, name, deferred):
    table = table_with_references(name)
    original_constraints = set(table.constraints)
    emitted = []
    def create(table, **kwargs):
        emitted.append(str(CreateTable(table).compile(dialect=dialect)))
    impl = SimpleNamespace(dialect=dialect, create_table=create)
    with legacy_postgres_foreign_key_order(impl):
        impl.create_table(table)
    assert ('REFERENCES ai_conversations' not in emitted[0]) is deferred
    assert 'REFERENCES users' in emitted[0]
    assert table.constraints == original_constraints
    assert impl.create_table is create


def test_failed_ddl_restores_table_and_implementation():
    table = table_with_references()
    original_constraints = set(table.constraints)
    def fail(*args, **kwargs):
        raise RuntimeError('DDL failed')
    impl = SimpleNamespace(dialect=postgresql.dialect(), create_table=fail)
    with pytest.raises(RuntimeError):
        with legacy_postgres_foreign_key_order(impl):
            impl.create_table(table)
    assert impl.create_table is fail and table.constraints == original_constraints

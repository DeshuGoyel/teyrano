"""PostgreSQL compatibility for the immutable 005 forward-reference DDL.

SQLite allows a foreign key to a table created later; PostgreSQL does not. Defer
only the historical agent_actions -> ai_conversations constraint. Revision 024
installs/verifies it after both tables exist. No data, role or RLS changes.
"""
from contextlib import contextmanager


@contextmanager
def legacy_postgres_foreign_key_order(implementation):
    if implementation.dialect.name != 'postgresql':
        yield
        return
    original = implementation.create_table

    def create_table(table, **kwargs):
        deferred = [constraint for constraint in table.constraints
                    if table.name == 'agent_actions'
                    and getattr(constraint, 'elements', None)
                    and [element.parent.name for element in constraint.elements] == ['conversation_id']
                    and [element.target_fullname for element in constraint.elements] == ['ai_conversations.id']]
        for constraint in deferred:
            table.constraints.remove(constraint)
        try:
            return original(table, **kwargs)
        finally:
            table.constraints.update(deferred)

    implementation.create_table = create_table
    try:
        yield
    finally:
        implementation.create_table = original

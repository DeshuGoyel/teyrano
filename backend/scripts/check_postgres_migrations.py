"""Real PostgreSQL bootstrap/upgrade checks on disposable LOCAL databases only."""
import argparse
import asyncio
import json
import os
from pathlib import Path
import secrets
import subprocess
import sys
import uuid

import sqlalchemy as sa
from sqlalchemy.engine import make_url
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
checks = []


def check(name, condition):
    checks.append({'check': name, 'passed': bool(condition)})
    if not condition:
        raise AssertionError(name)


async def migrate(url, target='head'):
    env = dict(os.environ)
    env.pop('TEST_DATABASE_URL', None)
    env['DATABASE_URL'] = url.render_as_string(hide_password=False)
    result = await asyncio.to_thread(subprocess.run, [sys.executable, '-m', 'alembic', 'upgrade', target],
                                    cwd=BACKEND, env=env, capture_output=True, text=True, timeout=180)
    check(f'Alembic upgrade {target}', result.returncode == 0)


async def schema_checks(engine):
    import app.models  # register all metadata, never create_all
    from app.core.database import Base, detect_schema_drift
    async with engine.connect() as connection:
        tables = await connection.run_sync(lambda conn: set(sa.inspect(conn).get_table_names()))
        foreign_keys = await connection.run_sync(lambda conn: sa.inspect(conn).get_foreign_keys('agent_actions'))
        enums = await connection.run_sync(lambda conn: sa.inspect(conn).get_enums())
    check('all model tables exist from migrations alone', set(Base.metadata.tables) <= tables)
    check('all model columns exist from migrations alone', not await detect_schema_drift(engine))
    check('conversation foreign key installed', any(fk['constrained_columns'] == ['conversation_id']
          and fk['referred_table'] == 'ai_conversations' and fk['options'].get('ondelete') == 'SET NULL' for fk in foreign_keys))
    async with engine.connect() as connection:
        private = (await connection.execute(sa.text(
            "SELECT relname, relrowsecurity FROM pg_class WHERE oid IN ('viewing_requests'::regclass, 'viewing_agreements'::regclass, 'listing_issue_reports'::regclass)"))).all()
        policies = await connection.scalar(sa.text(
            "SELECT count(*) FROM pg_policy WHERE polrelid IN ('viewing_requests'::regclass, 'viewing_agreements'::regclass, 'listing_issue_reports'::regclass)"))
    check('private follow-up tables have PostgreSQL row security enabled', len(private) == 3 and all(row[1] for row in private))
    check('no direct non-owner row policies expose private follow-up data', policies == 0)
    async with engine.connect() as connection:
        onboarding = (await connection.execute(sa.text("SELECT relname, relrowsecurity FROM pg_class WHERE oid IN ('owner_intakes'::regclass, 'app_notifications'::regclass)"))).all()
        direct = await connection.scalar(sa.text("SELECT count(*) FROM pg_policy WHERE polrelid IN ('owner_intakes'::regclass, 'app_notifications'::regclass)"))
    check('onboarding and notifications have PostgreSQL row security enabled', len(onboarding)==2 and all(row[1] for row in onboarding))
    check('no direct row policies expose private onboarding or notifications', direct==0)
    core = {item['name']: item['labels'] for item in enums}
    check('core enum labels match ORM names', all(all(value == value.upper() for value in core[name])
          for name in ('roleenum', 'documentstatus', 'jobstatus', 'taskstatus')))


async def api_checks():
    import httpx
    from app.main import app
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url='http://test') as client:
        password = 'Test9!' + secrets.token_hex(12)
        email = 'postgres-check@example.com'
        registered = await client.post('/api/v1/auth/register', json={"accepted_terms": True, "accepted_privacy_notice": True, 'email': email, 'name': 'Synthetic PG check', 'password': password})
        check('Postgres registration', registered.status_code == 201)
        headers = {'Authorization': 'Bearer ' + registered.json()['access_token']}
        login = await client.post('/api/v1/auth/login', json={'email': email, 'password': password})
        check('Postgres login', login.status_code == 200)
        workspaces = await client.get('/api/v1/workspaces', headers=headers)
        check('Postgres workspace membership serialization', workspaces.status_code == 200 and len(workspaces.json()) == 1)
        ws = workspaces.json()[0]['id']
        task = await client.post(f'/api/v1/workspaces/{ws}/tasks', headers=headers, json={'title': 'Synthetic PG task'})
        check('Postgres task enum write', task.status_code == 201 and task.json()['status'] == 'todo')
        task = await client.patch('/api/v1/tasks/' + task.json()['id'], headers=headers, json={'status': 'done'})
        check('Postgres task enum update', task.status_code == 200 and task.json()['status'] == 'done')
        pipelines = await client.get('/api/v1/crm/pipelines', headers=headers)
        check('Postgres initial CRM pipeline', pipelines.status_code == 200 and bool(pipelines.json()))
        upload = await client.post(f'/api/v1/workspaces/{ws}/documents/upload', headers=headers,
                                   files={'file': ('pg-test.txt', b'Synthetic PostgreSQL migration test content', 'text/plain')})
        check('Postgres document/job enum writes', upload.status_code == 201)
        documents = await client.get(f'/api/v1/workspaces/{ws}/documents', headers=headers)
        check('Postgres document background status persisted', documents.status_code == 200
              and documents.json()[0]['status'] == 'indexed')
        from app.core.database import AsyncSessionLocal
        from app.models.models import Job, JobStatus
        async with AsyncSessionLocal() as session:
            jobs = (await session.scalars(sa.select(Job.status))).all()
            check('Postgres completed job status readable by ORM', jobs == [JobStatus.COMPLETED])
        application = await client.post('/api/v1/owner-intakes', headers=headers, json={'provider_role':'owner','title':'Synthetic private onboarding','country':'IN','city':'Pune','property_type':'apartment','asking_price':100000,'currency':'INR'})
        check('Postgres private onboarding draft persisted', application.status_code==201 and application.json()['status']=='draft')
        private_applications=await client.get('/api/v1/owner-intakes',headers=headers)
        check('Postgres onboarding JSON reads without fabricated availability', private_applications.status_code==200 and private_applications.json()[0]['details']['availability']=='unknown')
        inbox=await client.get('/api/v1/notifications',headers=headers)
        check('Postgres private notification inbox returns genuine empty state', inbox.status_code==200 and inbox.json()['unread_count']==0)
        # Synthetic follow-up records in this disposable local database only.
        from datetime import datetime, timedelta, timezone
        from app.models.property import Listing, ListingStatus
        from app.models.listing_publication import ListingPublication
        prop = await client.post('/api/v1/properties/', headers=headers, json={
            'title': 'Synthetic PG viewing fixture', 'address_line1': 'Private test address', 'city': 'Mumbai',
            'country_code': 'IN', 'state_province': 'MH', 'postal_code': '400001', 'property_type': 'apartment'})
        check('Postgres viewing property created', prop.status_code == 201)
        listing = await client.post('/api/v1/listings/', headers=headers, json={
            'property_id': prop.json()['id'], 'listing_type': 'sale', 'asking_price': 1000000})
        check('Postgres viewing listing draft created', listing.status_code == 201)
        lid = listing.json()['id']
        async with AsyncSessionLocal() as session:
            row = await session.get(Listing, lid)
            row.status = ListingStatus.ACTIVE
            session.add(ListingPublication(listing_id=lid, source='owner-provided', consent_verified=True,
                                           is_demo=False, approx_lat=19, approx_lng=72))
            await session.commit()
        buyer = await client.post('/api/v1/auth/register', json={'accepted_terms': True,
            'accepted_privacy_notice': True, 'email': 'pg-viewing-buyer@example.com',
            'name': 'Synthetic buyer', 'password': password})
        check('Postgres viewing buyer registered', buyer.status_code == 201)
        buyer_headers = {'Authorization': 'Bearer ' + buyer.json()['access_token']}
        request = await client.post('/api/v1/listings/'+lid+'/viewing-requests', headers=buyer_headers,
            json={'proposed_at': (datetime.now(timezone.utc)+timedelta(days=2)).isoformat()})
        check('Postgres viewing request persisted', request.status_code == 201 and request.json()['status'] == 'requested')
        rid = request.json()['id']
        outcomes = await asyncio.gather(
            client.patch('/api/v1/viewing-requests/'+rid, headers=headers, json={'action':'accept','version':1}),
            client.patch('/api/v1/viewing-requests/'+rid, headers=buyer_headers, json={'action':'cancel','version':1}))
        check('Postgres concurrent viewing transitions permit one revision only', sorted(r.status_code for r in outcomes) == [200,409])
        report = await client.post('/api/v1/listings/'+lid+'/issue-reports', headers=buyer_headers,
            json={'category':'price','description':'Synthetic private PostgreSQL report'})
        check('Postgres issue report persisted', report.status_code == 201)
        check('Postgres seller cannot read private issue queue',
              (await client.get('/api/v1/admin/listing-issue-reports', headers=headers)).status_code == 403)
        public = await client.get('/api/listings')
        check('Postgres issue report does not hide authorized listing', public.status_code == 200 and public.json()['total'] == 1)



async def foreign_key_checks(engine):
    from app.models.models import User
    from app.models.agent_profile import AIConversation, AgentAction
    from sqlalchemy.exc import IntegrityError
    async with AsyncSession(engine, expire_on_commit=False) as session:
        user = User(email='fk-check@example.com', name='Synthetic FK fixture', password_hash='test-only-not-a-login')
        session.add(user); await session.commit()
        user_id = user.id
    rejected = False
    async with AsyncSession(engine) as session:
        session.add(AgentAction(user_id=user_id, conversation_id=str(uuid.uuid4()), action_type='test', payload={}))
        try:
            await session.commit()
        except IntegrityError as error:
            rejected = getattr(error.orig, 'sqlstate', None) == '23503'
            await session.rollback()
    check('physical missing-conversation reference rejected', rejected)
    async with AsyncSession(engine, expire_on_commit=False) as session:
        conversation = AIConversation(user_id=user_id)
        session.add(conversation); await session.flush()
        action = AgentAction(user_id=user_id, conversation_id=conversation.id, action_type='test', payload={})
        session.add(action); await session.commit()
        await session.execute(sa.delete(AIConversation).where(AIConversation.id == conversation.id)); await session.commit()
        await session.refresh(action)
        check('conversation deletion retains action with SET NULL', action.conversation_id is None)


async def legacy_checks(engine, url):
    await migrate(url, '023_publication_reviews')
    from app.models.models import User, Workspace, Membership, RoleEnum
    async with AsyncSession(engine, expire_on_commit=False) as session:
        user = User(email='retention@example.com', name='Preserved test user', password_hash='test-only-not-a-login')
        session.add(user); await session.flush()
        workspace = Workspace(name='Preserved workspace', owner_id=user.id)
        session.add(workspace); await session.flush()
        await session.execute(Membership.__table__.insert().values(user_id=user.id, workspace_id=workspace.id,
                             role=sa.literal_column("'owner'")))
        await session.commit()
        user_id = user.id
    async with engine.begin() as connection:
        await connection.execute(sa.text('ALTER TABLE agent_actions ADD CONSTRAINT legacy_preserved_fk FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE SET NULL'))
    await migrate(url)
    async with AsyncSession(engine) as session:
        user = await session.get(User, user_id)
        role = await session.scalar(sa.select(Membership.role).where(Membership.user_id == user_id))
        check('legacy user and enum-backed membership retained', user.name == 'Preserved test user' and role == RoleEnum.OWNER)
    async with engine.connect() as connection:
        foreign_keys = await connection.run_sync(lambda conn: sa.inspect(conn).get_foreign_keys('agent_actions'))
    check('existing conversation FK preserved', any(fk['name'] == 'legacy_preserved_fk' for fk in foreign_keys))


async def run(url):
    created = []
    admin = create_async_engine(url, isolation_level='AUTOCOMMIT')
    try:
        for mode in ('fresh', 'legacy'):
            name = 'teyrano_migration_' + mode + '_' + uuid.uuid4().hex
            async with admin.connect() as connection:
                await connection.execute(sa.text('CREATE DATABASE ' + name))
            created.append(name)
            target = url.set(database=name)
            engine = create_async_engine(target)
            try:
                if mode == 'fresh':
                    os.environ['DATABASE_URL'] = target.render_as_string(hide_password=False)
                    await migrate(target)
                    await schema_checks(engine)
                    await api_checks()
                    await foreign_key_checks(engine)
                    await migrate(target)  # repeated deployment must be safe
                    from app.core.database import engine as app_engine
                    await app_engine.dispose()
                else:
                    await legacy_checks(engine, target)
            finally:
                await engine.dispose()
    finally:
        for name in created:
            async with admin.connect() as connection:
                await connection.execute(sa.text('DROP DATABASE ' + name + ' WITH (FORCE)'))
        await admin.dispose()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--allow-local-test-databases', action='store_true', required=True)
    parser.parse_args()
    url = make_url(os.environ['DATABASE_URL'])
    if url.host not in ('localhost', '127.0.0.1') or not (url.database or '').startswith('teyrano_migration_'):
        raise ValueError('Only a dedicated local migration-test database is allowed')
    os.environ.update(ENVIRONMENT='development', DEBUG='false', LLM_PROVIDER='mock', EMBEDDING_PROVIDER='mock',
                      SMTP_HOST='', SENTRY_DSN='', LOCAL_STORAGE_DIR='/tmp/teyrano-pg-migration-test-storage')
    try:
        asyncio.run(run(url))
        print(json.dumps({'checks': checks, 'passed': len(checks), 'failed': 0}))
        return 0
    except Exception as error:
        print(json.dumps({'checks': checks, 'error_type': type(error).__name__}))
        return 1


if __name__ == '__main__':
    sys.exit(main())

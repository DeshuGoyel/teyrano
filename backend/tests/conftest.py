import asyncio
import os
import sys
import shutil
import tempfile
import pytest
import pytest_asyncio

# Ensure app package is discoverable
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ["TEST_DATABASE_URL"] = "sqlite+aiosqlite:///:memory:"

from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.main import app
from app.core.database import Base, get_db
from app.core.security import create_access_token, get_password_hash
from app.models.models import User, Workspace, Membership, RoleEnum

# Test SQLite async database with shared file
TEST_DATABASE_URL = "sqlite+aiosqlite:///./test_temp.db"

test_engine = create_async_engine(TEST_DATABASE_URL, echo=False)
TestSessionLocal = async_sessionmaker(
    bind=test_engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

import app.core.database as db_mod
db_mod.AsyncSessionLocal = TestSessionLocal
db_mod.engine = test_engine


# (Obsolete session-scoped event_loop removed for pytest-asyncio compatibility)


@pytest_asyncio.fixture(autouse=True)
async def setup_test_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture(autouse=True)
async def isolate_storage_dir():
    """Point the local storage backend at a throwaway temp dir for each test."""
    from app.core.config import settings

    tmp = tempfile.mkdtemp(prefix="teyrano_test_storage_")
    original = settings.LOCAL_STORAGE_DIR
    settings.LOCAL_STORAGE_DIR = tmp
    yield
    settings.LOCAL_STORAGE_DIR = original
    shutil.rmtree(tmp, ignore_errors=True)


@pytest_asyncio.fixture(autouse=True)
async def relax_rate_limits():
    """Rate limiters are shared in-memory across the whole run; relax them and
    clear the windows so functional tests (e.g. lockout) never trip 429s."""
    from app.core.config import settings
    from app.core import middleware

    original_auth_limit = settings.AUTH_RATE_LIMIT_PER_MINUTE
    original_global_limit = settings.RATE_LIMIT_PER_MINUTE
    settings.AUTH_RATE_LIMIT_PER_MINUTE = 10000
    settings.RATE_LIMIT_PER_MINUTE = 10000
    middleware.client_request_counts.clear()
    middleware.auth_request_counts.clear()
    yield
    settings.AUTH_RATE_LIMIT_PER_MINUTE = original_auth_limit
    settings.RATE_LIMIT_PER_MINUTE = original_global_limit
    middleware.client_request_counts.clear()
    middleware.auth_request_counts.clear()


@pytest_asyncio.fixture(autouse=True)
async def isolate_redis():
    """Default Redis to unconfigured in the test suite so general tests do not
    depend on a live Redis server or dev .env defaults."""
    from app.core.config import settings
    from app.core.redis import close_redis_client

    original = settings.REDIS_URL
    settings.REDIS_URL = None
    await close_redis_client()
    yield
    settings.REDIS_URL = original
    await close_redis_client()


async def override_get_db():
    async with TestSessionLocal() as session:
        yield session


app.dependency_overrides[get_db] = override_get_db


@pytest_asyncio.fixture
async def async_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest_asyncio.fixture
async def seed_test_users():
    """Seed Owner, Editor, Viewer users in a test workspace."""
    async with TestSessionLocal() as session:
        owner = User(
            email="testowner@teyrano.example",
            name="Test Owner",
            password_hash=get_password_hash("Password123!"),
        )
        editor = User(
            email="testeditor@teyrano.example",
            name="Test Editor",
            password_hash=get_password_hash("Password123!"),
        )
        viewer = User(
            email="testviewer@teyrano.example",
            name="Test Viewer",
            password_hash=get_password_hash("Password123!"),
        )
        session.add_all([owner, editor, viewer])
        await session.flush()

        ws = Workspace(
            name="Test Workspace",
            owner_id=owner.id,
            plan="pro",
        )
        session.add(ws)
        await session.flush()

        m_owner = Membership(workspace_id=ws.id, user_id=owner.id, role=RoleEnum.OWNER)
        m_editor = Membership(workspace_id=ws.id, user_id=editor.id, role=RoleEnum.EDITOR)
        m_viewer = Membership(workspace_id=ws.id, user_id=viewer.id, role=RoleEnum.VIEWER)
        session.add_all([m_owner, m_editor, m_viewer])
        await session.commit()

        return {
            "workspace_id": ws.id,
            "owner": {"user": owner, "token": create_access_token(owner.id)},
            "editor": {"user": editor, "token": create_access_token(editor.id)},
            "viewer": {"user": viewer, "token": create_access_token(viewer.id)},
        }

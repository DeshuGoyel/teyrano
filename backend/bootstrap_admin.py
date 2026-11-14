"""Explicit, auditable platform-admin bootstrap for an existing account.

Run from ``backend/`` after creating the operator account normally:
``python bootstrap_admin.py --email ops@example.com``.
Public registration never grants production admin access because mailbox
ownership is not verified by this application.
"""

import argparse
import asyncio
import sys

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

import app.models  # noqa: F401 - register every mapper before opening the session
from app.core.config import settings
from app.core.database import AsyncSessionLocal
from app.core.rbac import log_audit_event
from app.models.models import User


async def bootstrap_admin_user(db: AsyncSession, email: str) -> User:
    """Promote an existing account and append an audit event; never create users."""
    normalized_email = (email or "").strip().lower()
    if not normalized_email or "@" not in normalized_email:
        raise ValueError("Provide a valid account email address.")

    result = await db.execute(
        select(User).where(func.lower(User.email) == normalized_email)
    )
    user = result.scalar_one_or_none()
    if user is None:
        raise LookupError("No existing account matches that email. Register the account first.")
    if user.is_admin:
        return user

    user.is_admin = True
    await log_audit_event(
        db,
        user.id,
        "admin.bootstrap",
        "user",
        {"method": "operator_cli"},
    )
    await db.commit()
    await db.refresh(user)
    return user


async def _run(email: str) -> int:
    if (settings.ENVIRONMENT or "").lower() not in ("production", "prod"):
        print("Refusing admin bootstrap outside production environment.", file=sys.stderr)
        return 2
    async with AsyncSessionLocal() as db:
        try:
            user = await bootstrap_admin_user(db, email)
        except (ValueError, LookupError) as exc:
            print(str(exc), file=sys.stderr)
            return 1
    print(f"Platform-admin access enabled for existing account {user.email}.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Promote an existing account to platform admin.")
    parser.add_argument("--email", required=True, help="Existing operator account email")
    args = parser.parse_args()
    return asyncio.run(_run(args.email))


if __name__ == "__main__":
    raise SystemExit(main())

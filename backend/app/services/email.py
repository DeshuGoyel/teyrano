"""Outbound email — deliberately honest about what this build can and cannot do.

There is no SMTP/API transport wired in this build. Rather than silently
pretending a reset mail was sent, ``deliver_password_reset`` behaves per
environment:

* If ``SMTP_HOST`` is configured we log a loud warning that a transport is still
  unimplemented (so a deploy that *expects* mail fails visibly).
* In development we log the raw token so the flow is usable end-to-end locally.
* In production, with no transport, we log an error WITHOUT the token: a reset
  request must never leak its secret into production logs, and the missing mail
  setup must be fixed rather than worked around.

``auth.forgot-password`` always returns the same generic response regardless of
what happens here, so this function's behaviour can never be used to enumerate
accounts.
"""
import logging

from app.core.config import settings

logger = logging.getLogger("email")


def deliver_password_reset(email: str, token: str) -> None:
    """Hand off a reset token for delivery (see module docstring)."""
    if getattr(settings, "SMTP_HOST", ""):
        logger.warning(
            "SMTP_HOST is set but no email transport is implemented; "
            "password reset email was NOT sent. Wire a transport (SES/SMTP)."
        )
        return

    env = (settings.ENVIRONMENT or "").lower()
    if env in ("production", "prod"):
        logger.error(
            "Password reset requested but no email transport is configured; "
            "the user cannot complete the reset until one is wired."
        )
        return

    logger.warning("DEV password reset token for %s: %s", email, token)

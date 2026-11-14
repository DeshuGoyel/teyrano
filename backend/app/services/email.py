"""Outbound email transport with production SMTP / SES support and honest dev fallback.

When ``SMTP_HOST`` is configured, emails are dispatched via standard SMTP with optional
TLS and authentication. Connection errors and transport exceptions are safely caught and
logged so that API endpoints (like password recovery) return their honest generic response
without leaking internals or crashing the request.

When ``SMTP_HOST`` is NOT configured:
* In development / test environments, the token and message are logged visibly so flows
  can be exercised end-to-end without external infrastructure.
* In production, an error is logged WITHOUT leaking the raw token into production logs,
  and no email is pretended to have been sent.
"""
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import logging
import smtplib
from typing import Optional

from app.core.config import settings

logger = logging.getLogger("email")


def send_email(
    to_email: str,
    subject: str,
    text_content: str,
    html_content: Optional[str] = None,
) -> bool:
    """Send an outbound email via SMTP if configured, or fall back to honest logging.

    Returns True if successfully sent (or logged in dev), False if unconfigured in prod
    or failed. Never raises to callers.
    """
    smtp_host = (getattr(settings, "SMTP_HOST", "") or "").strip()
    from_addr = f"{settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>"

    if smtp_host:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = from_addr
        msg["To"] = to_email

        part_plain = MIMEText(text_content, "plain", "utf-8")
        msg.attach(part_plain)

        if html_content:
            part_html = MIMEText(html_content, "html", "utf-8")
            msg.attach(part_html)

        try:
            port = int(getattr(settings, "SMTP_PORT", 587) or 587)
            with smtplib.SMTP(smtp_host, port, timeout=10.0) as server:
                if getattr(settings, "SMTP_TLS", True):
                    server.starttls()
                user = getattr(settings, "SMTP_USER", "")
                password = getattr(settings, "SMTP_PASSWORD", "")
                if user and password:
                    server.login(user, password)
                server.send_message(msg)
            logger.info("Successfully delivered email to %s (subject: %s)", to_email, subject)
            return True
        except Exception as exc:
            logger.error("Failed to send email to %s via SMTP (%s:%s): %s", to_email, smtp_host, port, exc)
            return False

    env = (settings.ENVIRONMENT or "").lower()
    if env in ("production", "prod"):
        logger.error(
            "Outbound email to %s skipped: no SMTP transport configured in production.",
            to_email,
        )
        return False

    logger.info("DEV email dispatch to %s (subject: %r): %s", to_email, subject, text_content)
    return True


def deliver_password_reset(email: str, token: str) -> bool:
    """Deliver a single-use password reset token to the account email.

    When SMTP is configured, sends a formatted plain+HTML email.
    When SMTP is unconfigured in development, logs the raw token for manual testing.
    In production without SMTP, logs a safe error without the token.
    """
    smtp_host = (getattr(settings, "SMTP_HOST", "") or "").strip()
    expire_mins = getattr(settings, "PASSWORD_RESET_EXPIRE_MINUTES", 30)

    if smtp_host:
        subject = "Reset your Teyrano password"
        text_content = (
            f"Hello,\n\n"
            f"We received a request to reset your password for your Teyrano account.\n\n"
            f"Your single-use password reset token is:\n{token}\n\n"
            f"This token expires in {expire_mins} minutes.\n"
            f"If you did not request a password reset, you can safely ignore this email.\n\n"
            f"— The Teyrano Team\n"
        )
        html_content = (
            f'<!DOCTYPE html>\n<html>\n<head><meta charset="utf-8"></head>\n'
            f'<body style="font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; line-height: 1.5; color: #111827; padding: 24px; background: #f8fafc;">\n'
            f'  <div style="max-width: 540px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">\n'
            f'    <div style="margin-bottom: 24px;">\n'
            f'      <span style="font-weight: 700; font-size: 20px; letter-spacing: -0.02em; color: #0f172a;">Teyrano</span>\n'
            f'    </div>\n'
            f'    <h2 style="margin-top: 0; color: #0f172a; font-size: 18px; font-weight: 600;">Reset your password</h2>\n'
            f'    <p style="color: #475569; font-size: 14px;">We received a request to reset the password for your account (<strong>{email}</strong>).</p>\n'
            f'    <p style="color: #475569; font-size: 14px;">Use the following single-use verification token to complete the reset:</p>\n'
            f'    <div style="background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 14px 18px; margin: 20px 0; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 15px; font-weight: 600; color: #0f172a; word-break: break-all; text-align: center;">\n'
            f'      {token}\n'
            f'    </div>\n'
            f'    <p style="font-size: 13px; color: #64748b;">This token will expire in {expire_mins} minutes. If you did not request this, no action is needed.</p>\n'
            f'    <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />\n'
            f'    <p style="font-size: 12px; color: #94a3b8; margin-bottom: 0;">Teyrano — Cross-border home-buying platform. Verified checks, honest pricing, licensed escrow.</p>\n'
            f'  </div>\n</body>\n</html>'
        )
        return send_email(email, subject, text_content, html_content)

    env = (settings.ENVIRONMENT or "").lower()
    if env in ("production", "prod"):
        logger.error(
            "Password reset requested but no email transport is configured; "
            "the user cannot complete the reset until one is wired."
        )
        return False

    logger.warning("DEV password reset token for %s: %s", email, token)
    return True

"""TLS SMTP delivery. SMTP acceptance is not proof of inbox delivery.

Recovery responses remain account-neutral; transport errors never expose recipient,
token, credentials or raw provider exception bodies in logs.
"""
import logging
import smtplib
import ssl
from email.message import EmailMessage
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from app.core.config import settings

logger = logging.getLogger('email')


def password_reset_link(base_url: str, token: str) -> str:
    parts = urlsplit(base_url)
    if parts.fragment:
        path, _, query = parts.fragment.partition('?')
        params = dict(parse_qsl(query))
        params['token'] = token
        return urlunsplit(parts._replace(fragment=f'{path}?{urlencode(params)}'))
    params = dict(parse_qsl(parts.query))
    params['token'] = token
    return urlunsplit(parts._replace(query=urlencode(params)))


def deliver_password_reset(email: str, token: str) -> bool:
    if not settings.smtp_configured:
        logger.error('Password reset email unavailable: SMTP is not configured.')
        return False
    message = EmailMessage()
    message['Subject'] = 'Reset your Teyrano password'
    message['From'] = settings.SMTP_FROM
    message['To'] = email
    link = password_reset_link(settings.PASSWORD_RESET_URL, token)
    message.set_content(f'A password reset was requested for your Teyrano account.\n\n'
                        f'Use this link within {settings.PASSWORD_RESET_EXPIRE_MINUTES} minutes:\n{link}\n\n'
                        'If you did not request this, ignore this message. Never share this link.')
    return _deliver_message(message)


def send_email(to_email: str, subject: str, text_content: str, html_content: str | None = None) -> bool:
    """Return SMTP acceptance only; never simulate delivery or log message contents."""
    if not settings.smtp_configured:
        logger.error('Outbound email unavailable: SMTP is not configured.')
        return False
    message = EmailMessage()
    message['Subject'] = subject
    message['From'] = settings.SMTP_FROM
    message['To'] = to_email
    message.set_content(text_content)
    if html_content:
        message.add_alternative(html_content, subtype='html')
    return _deliver_message(message)


def _deliver_message(message: EmailMessage) -> bool:
    context = ssl.create_default_context()
    try:
        if settings.SMTP_TLS_MODE == 'ssl':
            connection = smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10, context=context)
        else:
            connection = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10)
        with connection as smtp:
            if settings.SMTP_TLS_MODE == 'starttls':
                smtp.ehlo()
                smtp.starttls(context=context)
                smtp.ehlo()
            smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            refused = smtp.send_message(message)
            if refused:
                logger.error('Email recipient was not accepted by the SMTP transport.')
                return False
        return True
    except Exception as exc:
        logger.error('Email was not accepted by SMTP (%s).', type(exc).__name__)
        return False

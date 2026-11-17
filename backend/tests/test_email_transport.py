import ssl
import pytest
from pydantic import ValidationError
from app.core.config import Settings, settings
from app.services import email as delivery


@pytest.fixture
def configured(monkeypatch):
    for name, value in {'SMTP_HOST': 'smtp.example.com', 'SMTP_PORT': 587, 'SMTP_USERNAME': 'operator',
        'SMTP_PASSWORD': 'PRIVATE-PASSWORD', 'SMTP_FROM': 'support@example.com', 'SMTP_TLS_MODE': 'starttls',
        'PASSWORD_RESET_URL': 'https://app.example.com/app.html#/reset-password'}.items():
        monkeypatch.setattr(settings, name, value)


class MailServer:
    def __init__(self, *args, **kwargs):
        self.calls = []; self.message = None; self.context = kwargs.get('context')
    def __enter__(self): return self
    def __exit__(self, *args): return False
    def ehlo(self): self.calls.append('ehlo')
    def starttls(self, context): self.context = context; self.calls.append('tls')
    def login(self, *args): self.calls.append('login')
    def send_message(self, message): self.calls.append('send'); self.message = message; return {}


@pytest.mark.parametrize('mode', ['starttls', 'ssl'])
def test_transport_enforces_tls_before_auth_and_sends_actual_reset_link(configured, monkeypatch, mode):
    monkeypatch.setattr(settings, 'SMTP_TLS_MODE', mode)
    server = MailServer()
    monkeypatch.setattr(delivery.smtplib, 'SMTP' if mode == 'starttls' else 'SMTP_SSL', lambda *a, **k: server)
    if mode == 'ssl':
        def ssl_server(*args, **kwargs):
            server.context = kwargs['context']; return server
        monkeypatch.setattr(delivery.smtplib, 'SMTP_SSL', ssl_server)
    assert delivery.deliver_password_reset('buyer@example.com', 'PRIVATE-RESET-TOKEN') is True
    assert server.context.verify_mode == ssl.CERT_REQUIRED and server.context.check_hostname
    assert server.calls == (['ehlo', 'tls', 'ehlo', 'login', 'send'] if mode == 'starttls' else ['login', 'send'])
    text = server.message.get_content()
    assert 'https://app.example.com/app.html#/reset-password?token=PRIVATE-RESET-TOKEN' in text
    assert server.message['To'] == 'buyer@example.com'


def test_failure_returns_false_and_redacts_provider_body_recipient_and_token(configured, monkeypatch, caplog):
    def broken(*args, **kwargs):
        raise RuntimeError('PRIVATE-PASSWORD buyer@example.com PRIVATE-TOKEN')
    monkeypatch.setattr(delivery.smtplib, 'SMTP', broken)
    assert delivery.deliver_password_reset('buyer@example.com', 'PRIVATE-TOKEN') is False
    assert 'RuntimeError' in caplog.text
    assert all(secret not in caplog.text for secret in ['PRIVATE-PASSWORD', 'buyer@example.com', 'PRIVATE-TOKEN'])


@pytest.mark.parametrize('environment', ['production', 'development'])
def test_unconfigured_delivery_never_logs_token(monkeypatch, caplog, environment):
    monkeypatch.setattr(settings, 'SMTP_HOST', '')
    monkeypatch.setattr(settings, 'ENVIRONMENT', environment)
    assert delivery.deliver_password_reset('buyer@example.com', 'PRIVATE-TOKEN') is False
    assert 'PRIVATE-TOKEN' not in caplog.text and 'buyer@example.com' not in caplog.text


@pytest.mark.parametrize('override', [
    {'SMTP_HOST': 'mail.example.com'}, {'SMTP_PORT': 0}, {'SMTP_TLS_MODE': 'plaintext'},
    {'SMTP_HOST': 'mail.example.com', 'SMTP_USERNAME': 'name', 'SMTP_PASSWORD': 'secret',
     'SMTP_FROM': 'support@example.com', 'PASSWORD_RESET_URL': 'https://app.example.com/app.html'},
])
def test_incomplete_or_unsafe_mail_config_refuses(override):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, **override)


def test_reset_link_keeps_token_in_fragment_when_base_has_marketing_query():
    link = delivery.password_reset_link('https://app.example.com/app.html?source=email#/reset-password', 'a&b')
    assert link == 'https://app.example.com/app.html?source=email#/reset-password?token=a%26b'


def test_configuration_error_strings_do_not_print_password_values():
    with pytest.raises(ValidationError) as error:
        Settings(_env_file=None, SMTP_HOST='smtp.example.com', SMTP_PASSWORD='NEVER-PRINT-THIS-PASSWORD')
    assert 'NEVER-PRINT-THIS-PASSWORD' not in str(error.value)

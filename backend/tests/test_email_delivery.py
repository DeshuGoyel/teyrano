"""Generic mail retains TLS and never logs secret bodies."""
from unittest.mock import MagicMock, patch
import pytest
from app.core.config import settings
from app.services.email import send_email

@pytest.mark.parametrize('environment', ['development', 'staging', 'production'])
def test_generic_email_unconfigured_never_claims_delivery(monkeypatch, caplog, environment):
    monkeypatch.setattr(settings, 'SMTP_HOST', '')
    monkeypatch.setattr(settings, 'ENVIRONMENT', environment)
    assert send_email('person@example.com', 'Test', 'secret-token') is False
    assert 'secret-token' not in caplog.text
    assert 'person@example.com' not in caplog.text

def test_generic_email_uses_existing_tls_transport(monkeypatch):
    for key,value in {'SMTP_HOST':'smtp.example.com','SMTP_PORT':587,'SMTP_USERNAME':'user',
        'SMTP_PASSWORD':'secret','SMTP_FROM':'notice@example.com','PASSWORD_RESET_URL':'https://example.com/app.html#/reset-password'}.items():
        monkeypatch.setattr(settings,key,value)
    smtp=MagicMock();smtp.__enter__.return_value=smtp;smtp.send_message.return_value={}
    with patch('smtplib.SMTP', return_value=smtp):
        assert send_email('person@example.com','Notice','Body','<p>Body</p>') is True
    smtp.starttls.assert_called_once()
    smtp.login.assert_called_once_with('user','secret')
    message=smtp.send_message.call_args.args[0]
    assert message['To']=='person@example.com'
    assert message.is_multipart()

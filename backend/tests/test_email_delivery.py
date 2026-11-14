"""Unit tests for outbound email transport: dev honesty, prod safety, and SMTP dispatch."""
import smtplib
from unittest.mock import MagicMock, patch
import pytest

from app.core.config import settings
from app.services.email import deliver_password_reset, send_email


def test_dev_mode_logs_token_when_smtp_unconfigured(monkeypatch, caplog):
    monkeypatch.setattr(settings, "SMTP_HOST", "")
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")

    with caplog.at_level("WARNING"):
        ok = deliver_password_reset("buyer@example.com", "dev-token-999")
        assert ok is True
        assert "DEV password reset token for buyer@example.com: dev-token-999" in caplog.text


def test_prod_mode_refuses_and_does_not_leak_token_when_smtp_unconfigured(monkeypatch, caplog):
    monkeypatch.setattr(settings, "SMTP_HOST", "")
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")

    with caplog.at_level("ERROR"):
        ok = deliver_password_reset("victim@example.com", "sensitive-secret-token-xyz")
        assert ok is False
        # In production with no transport, token must NEVER appear in logs
        assert "sensitive-secret-token-xyz" not in caplog.text
        assert "no email transport is configured" in caplog.text


def test_smtp_dispatch_success(monkeypatch):
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.provider.com")
    monkeypatch.setattr(settings, "SMTP_PORT", 587)
    monkeypatch.setattr(settings, "SMTP_USER", "apikey")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "secret-pass")
    monkeypatch.setattr(settings, "SMTP_TLS", True)
    monkeypatch.setattr(settings, "EMAILS_FROM_EMAIL", "notify@teyrano.com")
    monkeypatch.setattr(settings, "EMAILS_FROM_NAME", "Teyrano")

    mock_smtp_instance = MagicMock()
    mock_smtp_class = MagicMock(return_value=mock_smtp_instance)
    mock_smtp_instance.__enter__.return_value = mock_smtp_instance

    with patch("smtplib.SMTP", mock_smtp_class):
        sent = deliver_password_reset("user@domain.com", "token-abc-123")
        assert sent is True
        mock_smtp_class.assert_called_once_with("smtp.provider.com", 587, timeout=10.0)
        mock_smtp_instance.starttls.assert_called_once()
        mock_smtp_instance.login.assert_called_once_with("apikey", "secret-pass")
        assert mock_smtp_instance.send_message.call_count == 1

        msg = mock_smtp_instance.send_message.call_args[0][0]
        assert msg["To"] == "user@domain.com"
        assert msg["From"] == "Teyrano <notify@teyrano.com>"
        assert "Reset your Teyrano password" in msg["Subject"]


def test_smtp_connection_failure_is_contained(monkeypatch, caplog):
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.provider.com")
    monkeypatch.setattr(settings, "SMTP_PORT", 587)

    with patch("smtplib.SMTP", side_effect=smtplib.SMTPConnectError(421, b"Service unavailable")):
        with caplog.at_level("ERROR"):
            sent = deliver_password_reset("user@domain.com", "token-fail-test")
            assert sent is False
            assert "Failed to send email" in caplog.text


def test_generic_send_email_dev_and_prod(monkeypatch):
    monkeypatch.setattr(settings, "SMTP_HOST", "")
    monkeypatch.setattr(settings, "ENVIRONMENT", "development")
    assert send_email("alice@domain.com", "Hello", "Welcome to Teyrano") is True

    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    assert send_email("alice@domain.com", "Hello", "Welcome to Teyrano") is False

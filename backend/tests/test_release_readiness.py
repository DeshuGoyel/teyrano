import os
from pathlib import Path
import subprocess
import sys
from release_readiness import readiness_report


def test_no_accounts_or_inventory_is_blocked_without_secret_values():
    report = readiness_report({'SECRET_KEY': 'NEVER-PRINT-THIS-SECRET'})
    assert not report['production_ready'] and not report['market_ready']
    assert 'NEVER-PRINT-THIS-SECRET' not in str(report)
    assert any(b['code'] == 'five_authorized_listings_not_verified' for b in report['blockers'])


def test_healthy_server_and_inventory_do_not_certify_legal_or_operational_readiness():
    report = readiness_report({}, {'production_health': True, 'authorized_listings': 5})
    assert not report['market_ready']
    assert any(b.get('field') == 'LAUNCH_LEGAL_REVIEW_REFERENCE' for b in report['blockers'])
    assert any(b['code'] == 'account_recovery_email_transport_not_implemented' for b in report['blockers'])


def test_container_entrypoint_uses_installed_async_driver_and_reaches_server_handoff(tmp_path):
    backend = Path(__file__).resolve().parents[1]
    fake = tmp_path / 'bin'
    fake.mkdir()
    server = fake / 'gunicorn'
    server.write_text('#!/bin/sh\nprintf "SERVER_HANDOFF_OK\\n"\n')
    server.chmod(0o755)
    env = dict(os.environ, ENVIRONMENT='development', RUN_MIGRATIONS='false',
               DATABASE_URL=f'sqlite+aiosqlite:///{tmp_path / "boot.db"}',
               PATH=f'{fake}:{Path(sys.executable).parent}:{os.environ["PATH"]}')
    result = subprocess.run(['bash', str(backend / 'entrypoint.sh')], cwd=backend, env=env,
                            capture_output=True, text=True, timeout=30)
    assert result.returncode == 0, result.stderr
    assert 'Database connection established.' in result.stdout
    assert 'SERVER_HANDOFF_OK' in result.stdout

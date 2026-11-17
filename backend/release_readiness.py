"""Read-only launch preflight. Reports evidence gaps; never deploys or seeds data."""
import argparse
import json
import os
from urllib.parse import urlsplit
import httpx


def readiness_report(environ, observed=None):
    observed = observed or {}
    blockers = []
    required = ('DATABASE_URL', 'SECRET_KEY', 'N8N_WEBHOOK_SECRET', 'CORS_ORIGINS',
                'LLM_PROVIDER', 'EMBEDDING_PROVIDER', 'MAP_TILES_URL')
    missing = [name for name in required if not environ.get(name, '').strip()]
    if missing:
        blockers.append({'code': 'production_configuration_missing', 'fields': missing})
    if environ.get('ENVIRONMENT') != 'production' or environ.get('DEBUG', '').lower() not in ('false', '0'):
        blockers.append({'code': 'production_mode_not_configured'})
    if not environ.get('DATABASE_URL', '').startswith('postgresql+asyncpg://'):
        blockers.append({'code': 'managed_postgres_not_configured'})
    if not observed.get('production_health'):
        blockers.append({'code': 'production_health_not_verified'})
    if observed.get('authorized_listings', 0) < 5:
        blockers.append({'code': 'five_authorized_listings_not_verified'})
    if not environ.get('LAUNCH_AGENT_CONSENT_REGISTER_REFERENCE'):
        blockers.append({'code': 'five_provider_consent_register_not_supplied'})
    for field in ('LAUNCH_LEGAL_REVIEW_REFERENCE', 'LAUNCH_BACKUP_RESTORE_REFERENCE',
                  'LAUNCH_SUPPORT_ADDRESS', 'LAUNCH_MONITORING_REFERENCE'):
        if not environ.get(field, '').strip():
            blockers.append({'code': 'operator_evidence_missing', 'field': field})
    if not all(environ.get(field, '').strip() for field in
               ('SMTP_HOST', 'SMTP_USERNAME', 'SMTP_PASSWORD', 'SMTP_FROM', 'PASSWORD_RESET_URL')):
        blockers.append({'code': 'account_recovery_email_not_configured'})
    if not environ.get('LAUNCH_RECOVERY_TEST_REFERENCE'):
        blockers.append({'code': 'real_recovery_delivery_not_verified'})
    if environ.get('STORAGE_BACKEND') == 's3':
        blockers.append({'code': 'object_storage_transport_not_implemented'})
    else:
        blockers.append({'code': 'persistent_storage_and_restore_require_operator_verification'})
    return {'production_ready': False, 'market_ready': False,
            'observed': observed, 'blockers': blockers,
            'note': 'Operator references are assertions, not independently verified legal, backup or provider evidence.'}


def probe(base_url):
    if urlsplit(base_url).scheme != 'https':
        raise ValueError('Production probes require HTTPS')
    with httpx.Client(base_url=base_url.rstrip('/'), timeout=15, follow_redirects=False) as client:
        health = client.get('/api/v1/health')
        catalogue = client.get('/api/listings', params={'page': 1, 'limit': 1})
        data = catalogue.json() if catalogue.status_code == 200 else {}
        total = data.get('total', 0)
        return {'production_health': health.status_code == 200 and health.json().get('environment') == 'production',
                'catalogue_status': catalogue.status_code,
                'authorized_listings': total if isinstance(total, int) and not isinstance(total, bool) and total >= 0 else 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-url', help='Optional production HTTPS origin to probe; no writes')
    args = parser.parse_args()
    try:
        observed = probe(args.base_url) if args.base_url else {}
    except Exception as exc:
        observed = {'probe_error': type(exc).__name__}  # never print credential-bearing URLs/errors
    report = readiness_report(os.environ, observed)
    try:
        from app.core.config import Settings
        values = {name: os.environ[name] for name in Settings.model_fields if name in os.environ}
        values['ENVIRONMENT'] = 'production'
        Settings(_env_file=None, **values)
    except Exception as exc:
        # Exception strings can include secret input values: report names only.
        fields = sorted({'.'.join(map(str, error['loc'])) or 'configuration'
                         for error in exc.errors()}) if hasattr(exc, 'errors') else ['configuration']
        report['blockers'].append({'code': 'production_boot_validation_failed', 'fields': fields})
    print(json.dumps(report, indent=2))
    return 0 if report['production_ready'] and report['market_ready'] else 1


if __name__ == '__main__':
    raise SystemExit(main())

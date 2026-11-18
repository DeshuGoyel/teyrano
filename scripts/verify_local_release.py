"""Run local repository checks; passing is not proof of market readiness.

Use the backend virtualenv's Python. No hosted service or real database is modified.
Optional PostgreSQL checks use the existing guarded disposable-local-DB checker.
"""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / 'backend'
FRONTEND = ROOT / 'frontend'


def run(args, cwd, env=None):
    return subprocess.run(args, cwd=cwd, env=env, check=True, text=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--postgres', action='store_true', help='Also test disposable local PostgreSQL databases')
    args = parser.parse_args()
    env = {**os.environ, 'ENVIRONMENT': 'development'}
    env.pop('TEST_DATABASE_URL', None)
    npm = shutil.which('npm.cmd' if os.name == 'nt' else 'npm')
    if not npm:
        raise SystemExit('npm is required; install Node and frontend dependencies first.')
    heads = subprocess.check_output([sys.executable, '-m', 'alembic', 'heads'], cwd=BACKEND, env=env, text=True)
    if len([line for line in heads.splitlines() if '(head)' in line]) != 1:
        raise SystemExit('Expected exactly one Alembic head.')
    with tempfile.TemporaryDirectory(prefix='teyrano-release-check-') as tmp:
        local = {**env, 'DATABASE_URL': 'sqlite+aiosqlite:///' + (Path(tmp) / 'check.db').as_posix()}
        run([sys.executable, '-m', 'alembic', 'upgrade', 'head'], BACKEND, local)
        run([sys.executable, 'dump_inventory.py'], BACKEND, local)
    run([sys.executable, '-m', 'pytest', '-q'], BACKEND, env)
    if args.postgres:
        run([sys.executable, 'scripts/check_postgres_migrations.py', '--allow-local-test-databases'], BACKEND, env)
    for step in ('lint', 'test', 'build', 'e2e'):
        run([npm, 'run', step], FRONTEND, env)
    for audit in ('design_audit.py', 'seo_audit.py'):
        run([sys.executable, 'scripts/' + audit], FRONTEND, env)
    print('Local checks passed. Hosted smoke, real inventory and external launch evidence remain separate.')


if __name__ == '__main__':
    try:
        main()
    except subprocess.CalledProcessError as error:
        raise SystemExit(error.returncode)

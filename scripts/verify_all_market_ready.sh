#!/usr/bin/env bash
# Historical filename retained; this verifies local code, not market readiness.
set -euo pipefail
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
exec "${TEYRANO_PYTHON:-python3}" "$SCRIPT_DIR/verify_local_release.py" "$@"

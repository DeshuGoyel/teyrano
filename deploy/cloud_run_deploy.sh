#!/usr/bin/env bash
# ==============================================================================
# Google Cloud Run Automated Deployment Script for the TEYRANO API
# ==============================================================================
set -euo pipefail

PROJECT_ID="${GCP_PROJECT_ID:?Set the operator-owned GCP project explicitly}"
REGION="${GCP_REGION:?Set the intended deployment region explicitly}"
RUNTIME_CONFIG="${GCP_RUNTIME_CONFIG_FILE:?Set a reviewed non-secret runtime YAML path}"
SECRET_BINDINGS="${GCP_SECRET_BINDINGS:?Set Secret Manager bindings, never plaintext credentials}"
test -f "${RUNTIME_CONFIG}" || { echo "Runtime configuration file is missing." >&2; exit 1; }
python - "${RUNTIME_CONFIG}" <<'PY'
import sys, yaml
config = yaml.safe_load(open(sys.argv[1], encoding="utf-8"))
if not isinstance(config, dict) or config.get("ENVIRONMENT") != "production":
    raise SystemExit("Runtime configuration must explicitly select production.")
if any(str(config.get(key, "")).lower() not in ("false", "0") for key in ("DEBUG", "DEMO_MODE")):
    raise SystemExit("Runtime configuration must explicitly disable DEBUG and DEMO_MODE.")
PY
SERVICE_NAME="teyrano-api"
RELEASE_SHA="$(git rev-parse --verify HEAD)"
git diff --quiet && git diff --cached --quiet || { echo "Commit reviewed changes before deployment." >&2; exit 1; }
if [ -n "$(git ls-files --others --exclude-standard -- backend)" ]; then
    echo "Untracked backend source must be reviewed and committed before deployment." >&2
    exit 1
fi
IMAGE_TAG="gcr.io/${PROJECT_ID}/${SERVICE_NAME}:${RELEASE_SHA}"

echo "=== 1. Building and Submitting Container Image to GCP Container Registry ==="
gcloud builds submit --project="${PROJECT_ID}" --tag="${IMAGE_TAG}" ./backend

echo "=== 2. Deploying to Cloud Run with Production Environment Variables ==="
gcloud run deploy "${SERVICE_NAME}" \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --image="${IMAGE_TAG}" \
    --platform=managed \
    --allow-unauthenticated \
    --min-instances=1 \
    --max-instances=10 \
    --cpu=2 \
    --memory=2Gi \
    --port=8000 \
    --env-vars-file="${RUNTIME_CONFIG}" \
    --update-secrets="${SECRET_BINDINGS}"

echo "=== 3. Read back the actual service URL ==="
gcloud run services describe "${SERVICE_NAME}" --project="${PROJECT_ID}" \
    --region="${REGION}" --format='value(status.url)'
echo "Deployment command completed. Custom-domain DNS/TLS and hosted smoke still require verification."

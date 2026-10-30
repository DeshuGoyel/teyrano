#!/usr/bin/env bash
# ==============================================================================
# Google Cloud Run Automated Deployment Script for AURELIA / TEYRANO API
# ==============================================================================
set -euo pipefail

PROJECT_ID="${GCP_PROJECT_ID:-teyrano-prod}"
REGION="${GCP_REGION:-asia-south1}" # Mumbai region
SERVICE_NAME="teyrano-api"
IMAGE_TAG="gcr.io/${PROJECT_ID}/${SERVICE_NAME}:latest"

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
    --set-env-vars="ENVIRONMENT=production,DEBUG=False" \
    --set-secrets="DATABASE_URL=teyrano-db-url:latest,SECRET_KEY=teyrano-secret-key:latest,OPENAI_API_KEY=teyrano-openai-key:latest,STRIPE_API_KEY=teyrano-stripe-key:latest,RAZORPAY_KEY_SECRET=teyrano-razorpay-secret:latest"

echo "=== 3. Mapping Custom Domain and Enforcing SSL ==="
gcloud beta run domain-mappings create \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --service="${SERVICE_NAME}" \
    --domain="api.teyrano.com" || true

echo "Cloud Run deployment complete: https://api.teyrano.com"

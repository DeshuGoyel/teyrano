#!/usr/bin/env bash
set -euo pipefail

echo "=========================================================="
echo " 1. DATABASE MIGRATION & SCHEMA DRIFT GATE (SQLite + PG)"
echo "=========================================================="
HEADS=$(alembic -c backend/alembic.ini heads | wc -l)
alembic -c backend/alembic.ini heads
if [ "$HEADS" -ne 1 ]; then
  echo "ERROR: Multiple Alembic heads detected ($HEADS). Run 'alembic merge heads'."
  exit 1
fi

rm -f /tmp/teyrano_full_verify.db
DATABASE_URL="sqlite:////tmp/teyrano_full_verify.db" alembic -c backend/alembic.ini upgrade head
rm -f /tmp/teyrano_full_verify.db

pytest backend/tests/test_migrations_match_models.py \
       backend/tests/test_schema_drift_guard.py \
       backend/tests/test_property_integrity.py -q

echo "=========================================================="
echo " 2. SLICE 1: INQUIRY, ROUTING, CRM & PRIVACY ISOLATION"
echo "=========================================================="
pytest backend/tests/test_inquiry_budget_honesty.py \
       backend/tests/test_crm_isolation.py \
       backend/tests/test_crm_dashboard_monthly.py \
       backend/tests/test_tenancy_tasks_chat.py \
       backend/tests/test_privacy_export_delete.py -q

echo "=========================================================="
echo " 3. SLICE 2: OFFERS, BID BOARD & DEAL STAGE INTEGRITY"
echo "=========================================================="
pytest backend/tests/test_bid_board.py \
       backend/tests/test_deal_stage_integrity.py \
       backend/tests/test_deals_listings_isolation.py \
       backend/tests/test_fx_ranking.py -q

echo "=========================================================="
echo " 4. SLICE 3: ESCROW, PAYMENTS, WEBHOOKS & VERIFICATIONS"
echo "=========================================================="
pytest backend/tests/test_escrow_tracker.py \
       backend/tests/test_payments_escrow.py \
       backend/tests/test_payments_reconciliation.py \
       backend/tests/test_webhooks.py \
       backend/tests/test_webhook_event_honesty.py \
       backend/tests/test_verifications.py \
       backend/tests/test_documents.py \
       backend/tests/test_documents_vault_isolation.py \
       backend/tests/test_agent_deals_closed.py \
       backend/tests/test_wallet.py -q

echo "=========================================================="
echo " 5. AI HONESTY, RBAC, SECURITY & PROD CONFIG GUARDS"
echo "=========================================================="
pytest backend/tests/test_ai_honesty.py \
       backend/tests/test_rag_honesty.py \
       backend/tests/test_listing_copy_honesty.py \
       backend/tests/test_seed_honesty.py \
       backend/tests/test_seed_guard.py \
       backend/tests/test_config_guards.py \
       backend/tests/test_unbacked_gates.py \
       backend/tests/test_labs_gate.py \
       backend/tests/test_auth_security.py \
       backend/tests/test_rbac.py \
       backend/tests/test_route_auth_policy.py \
       backend/tests/test_rate_limiting.py -q

echo "=========================================================="
echo " 6. FULL END-TO-END WORKFLOW & HONESTY SMOKE CHECK"
echo "=========================================================="
pytest backend/tests/test_slices_2_and_3_market_ready.py \
       backend/tests/test_workflow_journey.py -q

if [ -n "${HONESTY_SMOKE_EMAIL:-}" ] && [ -n "${HONESTY_SMOKE_PASSWORD:-}" ]; then
  python3 backend/scripts/honesty_smoke.py --email "$HONESTY_SMOKE_EMAIL" --password "$HONESTY_SMOKE_PASSWORD"
else
  echo "INFO: Skipping live honesty_smoke probe (requires live running server with --email and --password)."
fi

echo "✅ ALL MARKET-READY GATES PASSED."

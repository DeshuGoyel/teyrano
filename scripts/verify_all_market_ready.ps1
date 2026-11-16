$ErrorActionPreference = "Stop"

Write-Host "=========================================================="
Write-Host " 1. DATABASE MIGRATION & SCHEMA DRIFT GATE (SQLite + PG)"
Write-Host "=========================================================="
Set-Location "$PSScriptRoot\..\backend"
$heads = & .\venv\Scripts\python.exe -m alembic heads
Write-Host $heads
if ($heads.Count -ne 1) {
    Write-Error "ERROR: Multiple Alembic heads detected ($($heads.Count)). Run 'alembic merge heads'."
    exit 1
}

& .\venv\Scripts\python.exe -m alembic upgrade head
& .\venv\Scripts\python.exe -m pytest tests/test_migrations_match_models.py tests/test_schema_drift_guard.py tests/test_property_integrity.py -q

Write-Host "=========================================================="
Write-Host " 2. SLICE 1: INQUIRY, ROUTING, CRM & PRIVACY ISOLATION"
Write-Host "=========================================================="
& .\venv\Scripts\python.exe -m pytest tests/test_inquiry_budget_honesty.py tests/test_crm_isolation.py tests/test_crm_dashboard_monthly.py tests/test_tenancy_tasks_chat.py tests/test_privacy_export_delete.py -q

Write-Host "=========================================================="
Write-Host " 3. SLICE 2: OFFERS, BID BOARD & DEAL STAGE INTEGRITY"
Write-Host "=========================================================="
& .\venv\Scripts\python.exe -m pytest tests/test_bid_board.py tests/test_deal_stage_integrity.py tests/test_deals_listings_isolation.py tests/test_fx_ranking.py -q

Write-Host "=========================================================="
Write-Host " 4. SLICE 3: ESCROW, PAYMENTS, WEBHOOKS & VERIFICATIONS"
Write-Host "=========================================================="
& .\venv\Scripts\python.exe -m pytest tests/test_escrow_tracker.py tests/test_payments_escrow.py tests/test_payments_reconciliation.py tests/test_webhooks.py tests/test_webhook_event_honesty.py tests/test_verifications.py tests/test_documents.py tests/test_documents_vault_isolation.py tests/test_agent_deals_closed.py tests/test_wallet.py -q

Write-Host "=========================================================="
Write-Host " 5. AI HONESTY, RBAC, SECURITY & PROD CONFIG GUARDS"
Write-Host "=========================================================="
& .\venv\Scripts\python.exe -m pytest tests/test_ai_honesty.py tests/test_rag_honesty.py tests/test_listing_copy_honesty.py tests/test_seed_honesty.py tests/test_seed_guard.py tests/test_config_guards.py tests/test_unbacked_gates.py tests/test_labs_gate.py tests/test_auth_security.py tests/test_rbac.py tests/test_route_auth_policy.py tests/test_rate_limiting.py -q

Write-Host "=========================================================="
Write-Host " 6. FULL END-TO-END WORKFLOW & HONESTY SMOKE CHECK"
Write-Host "=========================================================="
& .\venv\Scripts\python.exe -m pytest tests/test_slices_2_and_3_market_ready.py tests/test_workflow_journey.py -q

if ($env:HONESTY_SMOKE_EMAIL -and $env:HONESTY_SMOKE_PASSWORD) {
    & .\venv\Scripts\python.exe scripts/honesty_smoke.py --email $env:HONESTY_SMOKE_EMAIL --password $env:HONESTY_SMOKE_PASSWORD
} else {
    Write-Host "INFO: Skipping live honesty_smoke probe (requires live running server with --email and --password)."
}

Write-Host "✅ ALL MARKET-READY GATES PASSED." -ForegroundColor Green
Set-Location "$PSScriptRoot\.."

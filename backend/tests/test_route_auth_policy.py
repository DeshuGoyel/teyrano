"""Auth-boundary regression guard.

The whole security arc (payments, escrow, verifications, deals, CRM …) rests on
one invariant: every endpoint that reads tenant data or performs a side effect
MUST require an authenticated principal. Only a fixed set of intentionally
public routes (auth entrypoints, health, and read-only marketplace/catalog
surface) may be anonymous.

This test statically inspects every route in app/api/v1 and fails if an
endpoint is discovered that (a) has no auth dependency in its signature and
(b) is not in the explicit allowlist below. It cannot prevent a guard added as a
router-level dependency from being missed by the signature scan, so the
allowlist is maintained by hand — but it *will* catch the dangerous regression:
a newly added anonymous data endpoint.
"""
import os
import re


DECOR_RE = re.compile(r"@router\.(get|post|put|patch|delete)\(\s*(?:\"|')(?P<path>[^\"']*)")
GUARD_RE = re.compile(
    r"get_current_user|require_\w+|get_active_workspace|ensure_workspace_member|current_admin"
)

# app/api/v1 lives next to the tests/ package's parent (backend/).
API_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "api", "v1"))

# Endpoints that are legitimately anonymous (verified during the hardening
# sweep). Keyed by (router file, declared path).
PUBLIC_ALLOWLIST = {
    # Consent-only feed: explicit publication consent, non-demo ACTIVE rows,
    # public coordinates only; no owner/admin draft visibility override.
    ("public_listings.py", "/api/listings"),
    ("auth.py", "/register"),
    ("auth.py", "/login"),
    ("auth.py", "/refresh"),
    # Google OIDC entry points are intentionally public: start is rate-limited
    # and config-gated; callback binds one-time state to an HttpOnly SameSite
    # cookie and validates nonce/PKCE/ID-token claims; exchange redeems a short-
    # lived one-time grant. No route accepts a client-supplied user identity.
    ("google_auth.py", "/providers"),
    ("google_auth.py", "/google/start"),
    ("google_auth.py", "/google/callback"),
    ("google_auth.py", "/google/exchange"),
    # Recovery endpoints are public by design: they are protected by a
    # single-use token / generic response, not an existing session.
    ("auth.py", "/forgot-password"),
    ("auth.py", "/reset-password"),
    # Gateway webhooks are public by design: authenticity is the HMAC signature
    # over the raw body, not an existing session.
    ("payments.py", "/webhooks/{gateway}"),
    ("admin.py", "/health"),
    # Public marketplace browse (ACTIVE listings / public property catalog only).
    ("listings.py", "/"),
    ("listings.py", "/featured"),
    ("listings.py", "/{listing_id}"),
    ("listings.py", "/promotion-benchmark"),
    ("properties.py", "/"),
    ("properties.py", "/{property_id}"),
    ("properties.py", "/{property_id}/media"),
    ("properties.py", "/{property_id}/reviews"),
    # Public derivative only; the handler checks the property visibility state and
    # never serves the owner-only original through this route.
    ("property_photos.py", "/{property_id}/photos/{media_id}/display"),
    ("agent_profiles.py", "/search"),
    ("agent_profiles.py", "/{agent_id}"),
    ("agent_profiles.py", "/{agent_id}/listings"),
    # Public review feed: read-only marketplace reputation (no PII, no writes).
    ("agent_profiles.py", "/{agent_id}/reviews"),
    ("agent_commercial.py", "/subscriptions/plans"),
    # Public founding-seat funnel: an anonymous applicant writes one inbound
    # lead row (no account, no tenant data read, no side effect on existing
    # records). It is honeypot- and rate-guarded, and the matching admin list
    # ("/applications") is gated on require_platform_admin so it stays off this
    # allowlist via the signature scan.
    ("agent_profiles.py", "/founding-apply"),
    # Stateless calculators / curated public market content (no DB mutation, no PII).
    ("ai_agent.py", "/all-in-cost"),
    ("calculator.py", "/rent-vs-buy"),
    ("calculator.py", "/payment-schedule"),
    ("calculator.py", "/price-benchmark"),
    ("calculator.py", "/fx-remittance-plan"),
    ("ai_agent.py", "/generate-listing"),
    ("ai_agent.py", "/market-insights"),
    ("search_engine.py", "/properties"),
    ("search_engine.py", "/voice"),
    ("search_engine.py", "/autocomplete"),
    ("search_engine.py", "/trending"),
    ("search_engine.py", "/wanted"),
    # Buyer-facing public artifact + shared-secret inbound automation.
    ("verifications.py", "/{property_id}/certificate"),
    ("verifications.py", "/{property_id}/title-chain"),
    ("webhooks.py", "/webhooks/n8n/{workspace_id}"),
    # Public, non-sensitive FX reference data (no DB mutation, no PII).
    ("fx_rates.py", "/latest"),
    # Buyer-facing property-passport verification: shared-secret lookup by
    # passport number or SHA256 checksum. The secret acts as the capability
    # token (same pattern as the verifications.py certificate route); the
    # handler serves only the sealed verification record, never the owner-only
    # dossier or private property fields.
    ("passport.py", "/passport/verify/{passport_number}"),
    # Public market map: aggregate ACTIVE inventory per market at a curated city center,
    # no home-level data (no DB mutation, no PII).
    ("markets.py", "/map"),
    # Public buyer catalogue: the same collect_inventory aggregation as /map, per-home
    # cards restricted to the public whitelist (no address, no geo, no society, no
    # seller id), plus a server-computed all-in figure (no DB mutation, no PII).
    ("markets.py", "/catalogue"),
    # Filtered and paginated variant of the same public whitelist; no private data or writes.
    ("markets.py", "/catalogue/search"),
}


def _func_signature(src: str, start: int) -> str:
    i = src.find("def ", start)
    if i < 0:
        return ""
    depth, k = 0, src.find("(", i)
    while k < len(src):
        if src[k] == "(":
            depth += 1
        elif src[k] == ")":
            depth -= 1
            if depth == 0:
                break
        k += 1
    return src[i:k + 1]


def test_no_unaccounted_public_endpoints():
    violations = []
    for fn in sorted(os.listdir(API_DIR)):
        if not fn.endswith(".py") or fn == "__init__.py":
            continue
        src = open(os.path.join(API_DIR, fn), encoding="utf-8").read()
        for m in DECOR_RE.finditer(src):
            if GUARD_RE.search(_func_signature(src, m.start())):
                continue
            if (fn, m.group("path")) not in PUBLIC_ALLOWLIST:
                violations.append(f"{fn}: {m.group(1).upper()} {m.group('path')}")

    assert not violations, (
        "Anonymous endpoint(s) without an auth guard and not in the public "
        "allowlist (add Depends(get_current_user)/workspace scoping, or justify "
        "in PUBLIC_ALLOWLIST):\n  " + "\n  ".join(violations)
    )

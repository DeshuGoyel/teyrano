# Launch readiness — evidence required

Current status: **not production-ready and not market-ready**. On 18 November 2026,
read-only HTTP checks confirmed the Cloudflare Worker pages and API proxy, Render
staging health and Supabase connectivity. Listings returned no_authorized_listings.
Initial backend requests failed before Render became responsive; free-tier startup
latency remains an operational limitation. This is staging evidence, not legal,
provider, storage-persistence or real buyer-journey approval.

## Prepared in code

- Consent-only `/api/listings` and API-backed browse without sample fallback.
- Platform-admin consent review queue and approve/revoke actions, with private evidence
  reference, server-attributed reviewer/time and append-only audit events. Approval
  does not publish a draft, manufacture property checks or independently establish ownership.
- Curated public city centers, never private home geo; demo and unsupported-location
  approvals are blocked through the operator desk.
- Container database readiness uses installed async drivers rather than undeclared
  psycopg2. Connection failures do not print passwords or raw driver error bodies.
- `backend/release_readiness.py`: read-only, secret-redacted blocker report.
- Operator-only encrypted file backup/verify/staging restore CLI, bounded to a
  small local-volume pilot. See [storage recovery](STORAGE_RECOVERY.md). Local
  synthetic tests do not establish production backup or database recovery.
- [Six workflow audit repairs](slices/S31_workflow_repairs.md): non-ACTIVE buyer
  actions/readbacks fail closed, empty CRM pipeline setup, unsupported cost rules
  return unavailable rather than guessed totals, and mock AI cannot save reports.
- [PostgreSQL bootstrap repair](slices/S33_postgres_bootstrap.md): forward-FK order
  and legacy core enum-label compatibility, tested on real local PostgreSQL.
- [Unsent agent pilot kit](AGENT_PILOT_KIT.md): invitation draft, intake/revocation
  procedure and honestly empty five-provider register. The first five pilot listing
  slots are free by design; duration, later pricing and revenue activation remain gated
  by the [current business brief](BUSINESS_MODEL.md).

## Commercial design and current onboarding

The [current business brief](BUSINESS_MODEL.md) records confirmed business direction
with revenue activation after a documented supply/inquiry pilot and separate
commercial/legal review. It does not enable or disable checkout/fee code paths.
Paid/organic separation is incomplete: the consent-only browse endpoint uses
update order, but the legacy catalogue still prioritizes promotion bids. Sponsored
labeling alone does not establish an independent organic ranking.

Private Supabase Storage transport and owner/agent application review are now
implemented; see [setup and limitations](PRIVATE_STORAGE_ONBOARDING.md). Hosted
Storage credentials/live checks and newest deployment confirmation remain missing.
The local-only recovery tool does not restore remote Supabase objects. In-app
notifications are implemented; notification email remains unimplemented. These
updates do not establish any actual supply, traffic or willingness to pay.

## Remaining release gates

| Gate | Required evidence | Status |
|---|---|---|
| Hosting/TLS | Operator-owned frontend/API accounts, domains and HTTPS | Cloudflare and Render staging HTTPS HTTP smoke passed; no custom domain configured |
| Database | Managed PostgreSQL, migrations, healthy connection | Supabase connected; hosted health/listings API passed after bootstrap repair |
| Persistent storage | Supported transport and restore-tested persistence | Private Supabase transport is implemented and HTTP-mocked; hosted upload/download/erasure and remote-file/DB restore evidence remain missing. Local recovery does not restore remote objects; S3 remains unsupported |
| Account recovery | Mail transport and reset journey plus actual sender setup | TLS SMTP/reset UI implemented; sender configuration and actual inbox/reset smoke are missing |
| Inventory | Five actual providers, written permissions, review, ACTIVE listings and read-back | Missing |
| Legal/market review | Recorded review for the actual pilot markets, claims and terms | Missing |
| Support | Real monitored correction/withdrawal contact and named operator | Missing |
| Operations | Alerting, backup restore, rollback rehearsal, incident owner | Missing |
| Hosted smoke | Compatible deployed frontend/backend connected to real DB | Read-only pages/health/listings passed; signed-in real business journey remains unverified |
| Legacy public reads | Review consent rules on older `/api/v1/listings` and build-time inventory surfaces | Existing ACTIVE-based rules remain; consent-only guarantee currently applies to `/api/listings` and browse, not all older surfaces |

Payments and transaction services can stay outside a discovery pilot. Do not claim
payment, escrow, registry/KYC connectors, automated ownership verification or global
live coverage unless their specific capability and operational evidence exist.

## Read-only preflight

From the backend environment:

```sh
python release_readiness.py
python release_readiness.py --base-url https://YOUR-CONFIGURED-API-ORIGIN
```

No accounts, listings, writes, purchases or deployments are created. Exit 1 means
blocked. The tool validates production Settings and optionally probes health and
`/api/listings`; it reports field names/error types rather than secret values.
Its current output remains blocked by the code and external gaps above.

Operator references (assertions, not independent proof):

- `LAUNCH_AGENT_CONSENT_REGISTER_REFERENCE`
- `LAUNCH_LEGAL_REVIEW_REFERENCE`
- `LAUNCH_BACKUP_RESTORE_REFERENCE`
- `LAUNCH_SUPPORT_ADDRESS`
- `LAUNCH_MONITORING_REFERENCE`
- `LAUNCH_RECOVERY_TEST_REFERENCE`

Never invent reference values. A healthy server and five listing rows do not prove
five providers, legal sign-off, backups or monitored support.

## Execution order

1. Agree pilot markets, operator/support contact and pilot terms.
2. Create operator-owned hosting/database accounts. Configure secrets in their secret
   managers, not Git or chat; separate staging and production databases.
3. Close storage/recovery gaps; run configuration guards, migrations, complete suites,
   OpenAPI checks, audits and workflow validation.
4. Provision the operator through a controlled administrative process. No default
   administrator password or admin privilege through public registration.
5. Onboard and review five real providers using the pilot kit; no portal scraping.
6. Deploy staging, restore a backup, and test approve → public browse → revoke,
   unknown availability and service failures.
7. Prepare the exact release image/commit and rollback target. Request final public
   release approval with evidence, then repeat the hosted smoke after deployment.

No production push, merge, purchase, provider contact or public deployment was
performed during this local preparation.

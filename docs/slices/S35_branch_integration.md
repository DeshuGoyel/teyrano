# S35 — Consolidate all repository branches into staging

User request: inspect every branch and bring missing work into the deployed site.
Local integration branch: `slice/s35-branch-integration`. Deployment source remains
`slice/s32-cloudflare-staging`; no push to master, new application or stack switch.

## Plan and scope

1. Fetch all remote heads explicitly (the checkout originally fetched only the
   release-safety ref), compare ancestry and patch-equivalence, then inspect diffs.
2. Merge the five unique master commits into the working staging history. Resolve
   auth/CRM, session refresh/Google login, email transport and owner-listing type
   conflicts without losing the staging fixes.
3. Join immutable Alembic histories with a new merge revision; verify fresh and
   existing database upgrades. No hosted DB reset, migration stamping or RLS change.
4. Exercise new signup consent and auction UI states plus full backend/frontend
   suites, design/SEO, schema/OpenAPI and Worker deployment checks.
5. Push the tested integration to the existing staging branch and verify its SHA.

Touched surfaces: auth/register schema and audit, shared mail service, listing
promotion status and benchmark endpoints, wallet/auction console, signup consent
fields, pilot legal page, workflow helper module, dev-only seed additions, verification
scripts, new imported 023 FK revision plus 026 merge revision, OpenAPI and tests.
No owner/agent contacts, sample listings or new paid resources are published.
Risks: divergent schema histories, accidentally reintroducing simulated delivery or
unbacked legal/availability claims, older clients omitting explicit consent.

## Branch audit before integration

| Remote branch | Commits unique to branch | Result |
| --- | ---: | --- |
| `chore/r2-design-v3` | 0 | Already included in staging |
| `docs/refocus-pack` | 0 | Already included in staging |
| `docs/slice-records` | 0 | Already included in staging |
| `feat/buyer-ui-pack` | 0 | Already included in staging |
| `feat/complete-workflow` | 0 | Already included in staging |
| `feat/dark-mode-public-and-console` | 0 | Already included in staging |
| `feat/founding-seat-applications` | 0 | Already included in staging |
| `feat/p1-public-v3` | 0 | Already included in staging |
| `feat/production-readiness` | 0 | Already included in staging |
| `fix/mobile-labs-header-and-nav` | 0 | Already included in staging |
| `master` | 5 | Five commits to integrate |
| `slice/P-prod-release-safety` | 0 | Already included in staging |
| `slice/s32-cloudflare-staging` | 0 | Already included in staging |

All ten other local slice branches were also ancestors of current staging (or the
current branch itself); none contained unmerged commits. Master-only commits:
`d3b56de`, `eb0cb95`, `1e18e23`, `4cf056c`, `5b21927`.

## Integration decisions

- Keep the tested staging TLS SMTP settings and reset-link/session behavior. Add
  generic notification delivery through that same secure transport. Unconfigured
  email returns false in every environment; it never logs tokens or claims delivery.
- Keep initial CRM pipelines, refreshed sessions, Google exchange and owner photo
  management. Remove the duplicate getMyListings implementation and share its type.
- Require explicit terms/privacy acknowledgment (defaults false in client and API),
  record version and optional preferences in the audit. Optional interest does not
  activate an AI provider or marketing service. Existing accounts can still log in.
- The imported national cost gate falsely asserted counsel review and fixed national
  rates. No such review was supplied: that new gate has zero reviewed packs and
  fails closed. Existing dated reference calculators remain separate estimates.
- Pilot legal copy explicitly names pending legal review and missing external
  grievance contact. No invented privacy mailbox, escrow custody or complete
  erasure promise. Signup preference records are not represented as active controls.
- Auction UI loads persisted statuses and exposes loading/error/empty states;
  remove the unsupported real-time/live auction claim and guessed failure-state bids.
  Credits fund promotion days; ranking bid currency remains the listing currency.
- Imported transaction_workflow functions and display helpers are **pure helper
  logic**, not new persisted transaction APIs or proof of a connected escrow partner.
  Existing real offer/deal/escrow API permissions and provider gates are retained.
- Preserve the imported migration unchanged. New 026 joins its head and 025 into
  one chain. Legacy target_property_id repair runs only when that column exists.
- Historical verify_all_market_ready script filenames remain as wrappers, but now
  call one cross-platform local checker, propagate failures, use a disposable DB,
  and do not equate local tests with market/legal readiness. PowerShell execution
  requires Windows and is not claimed tested in this Linux workspace.
- Root render.yaml is a legacy optional blueprint; it is not applied. Existing
  Supabase/Render/Cloudflare accounts and settings remain the deployment path.

## Verification

Results are recorded after all checks complete. No synthetic inventory was loaded
into Supabase and no external notification was sent by this work.

Final checks actually run: **569 backend passed**, two dependency deprecation
warnings; **175 unit passed**; **196 browser passed**, three conditional empty-
inventory skips; **21 real PostgreSQL checks passed**. Fresh SQLite migration,
repeated upgrade and exactly one head `026_merge_branch_histories` passed. OpenAPI
regenerated identically at root/backend (169 paths). Lint, build, design/SEO,
actionlint, shell syntax/Python checker CLI and explicit-config Wrangler dry-run
passed. No hosted migration command, real email, payment or inventory write was run.

First focused UI run exposed an incorrect synthetic wallet route in the new test
stub (`/wallet/`), which was corrected to match the real client contract. Full
browser run then caught the imported legal page's missing dark skin; it was fixed,
not skipped, and the complete rerun passed. All old migrations were compared with
their source histories and remain unchanged.

Local PostgreSQL 16 used pgvector 0.8.1 compiled into the disposable fixture. The
host trust bundle was copied into that container for package downloads; certificate
verification was retained. This is not a modification to Supabase.

Feature entry points: `/app.html#/monetization` (Wallet & Plans: managed listings,
rank/outbid state and benchmark), `/app.html` → Create account (explicit consent),
`/legal.html` (pilot terms/privacy). Existing discovery, CRM, deal-room, property
photos, recovery and Privacy Desk remain reachable through the console. Pure
transaction helpers do not expose new partner payment capabilities.

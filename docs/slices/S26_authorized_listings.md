# S26 — consent-only GET /api/listings

## Scope

New branch: `slice/s26-authorized-listings`, based on `85cdd1d`.
Adds only the requested unversioned GET contract; `/api/v1/listings` and the
existing catalogue routes retain their existing behavior. No sample files change.

1. Inspect consent and visibility models; distinguish assertions from reviewed consent.
2. Persist default-deny consent/publication metadata in a new migration.
3. Add a public read-only route with explicit DTOs, local 400 validation, SQL
   filters/count/pagination, and evidence-based checks.
4. Test the contract and privacy boundaries, regenerate OpenAPI, and run release checks.

## Authorization assumptions

No existing `authorized` or `consent_verified` field was present. In particular,
`ListingImport.consent_basis` records an uploader assertion, not verified ownership
or publication consent. `Listing.status=ACTIVE` and `Property.is_verified` are not
substitutes for consent.

`listing_publications.consent_verified` is the new authoritative publication
permission; its database and ORM defaults are false. The table has one row per
listing, an explicit `owner-provided`/`agent-provided` source, approved public
approximate coordinates, an explicit demo marker, nullable availability, and an
update timestamp. There is no migration backfill and no automatic consent grant.
Existing listing create/update schemas cannot write these fields. A trusted review
process must populate the table after checking actual consent; this slice does not
add that administrative workflow or imply that any existing listing has consent.

Public read requires that row's consent flag to be true, the demo flag false,
and the listing ACTIVE with a stated city and country. The existing owner/admin
ability to preview drafts does not widen this public feed. A globally marked demo
instance (`DEMO_MODE` or `INVENTORY_IS_DEMO`) returns no items. Public coordinates
are read exclusively from this review record, never from private property geo.

## Contract decisions

- Filters match country/city case-insensitively; city matching is exact.
- Page defaults to 1, limit to 20 (1..50). Invalid values return 400 with field
  names and messages. This is route-local; other routes keep FastAPI's 422 behavior.
- `total` counts matching eligible listings before pagination. `empty_reason` is
  null when items exist. Empty pages use `filters_no_match` when any non-demo
  consent grant exists, otherwise `no_authorized_listings`. Consented drafts can
  affect that global reason but never expose their identity or data in the feed.
- Availability is `available` only for an explicit true publication flag. Both
  false and absent flags map to `unknown`, as required by the two-value contract.
- `checks_done` reads the latest verification event for each property field. Only
  source-checked/professionally-reviewed, sourced, reviewer-attributed, unexpired,
  non-future events qualify. Self-declarations, uploads and exceptions do not.
  A newer exception supersedes a previous passing event. A photo upload, stored
  coordinates, or a blanket property verification flag does not manufacture checks.
- `last_updated` is the newest listing/property/publication update in ISO datetime
  format. Prices stay in their recorded currency; no exchange rates are invented.

## Verification

Focused tests cover the requested empty, filter, pagination, unauthorized and
400 cases, plus exact output keys, private-field exclusion, availability,
consent revocation, demo instances, superseded/expired checks and OpenAPI types.
The OpenAPI diff adds only `/api/listings`; existing paths are unchanged.

Final validation:

- Full backend suite: **504 passed, 0 failed**, 2 dependency deprecation warnings.
- Frontend regression checks: 147 unit tests passed; 189 browser tests passed,
  3 conditional inventory cases skipped. Lint and TypeScript/Vite build passed.
- Design audit: 0 findings. SEO audit: 0 warnings, 0 failures.
- Alembic: single head `022_listing_publications`; fresh SQLite upgrade passed.
- OpenAPI: both copies regenerated, only one new path, no changed/removed paths.
- Actual HTTP smoke against the migrated database: GET `/api/listings` returned
  the exact empty response (200); `page=-1` returned field-specific validation
  (400); `/api/v1/listings/` retained its existing response shape (200).
- `git diff --check`: clean.

No push, merge, or deployment is part of this task.

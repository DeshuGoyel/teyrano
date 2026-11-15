# Slice B1 — Live buyer catalogue entry

Status: implemented on `slice/P-prod-release-safety`; no database migration.

## What changed

- `GET /api/v1/markets/catalogue/search` is an anonymous, read-only search endpoint. It reuses `collect_inventory()` and `_card_for()` so public card checks and all-in estimates match the existing `/markets/catalogue` data contract.
- Filters: title/city/listing ID search, city substring, country code, and minimum bedrooms. Sorts: newest first or most passed ledger results. Results are paginated with a bounded page size.
- `/browse.html` now opens the live catalogue by default. It fetches only the public search endpoint, exposes loading/error/empty states, and never substitutes fixtures on failure.
- The former 13-home design preview remains available at `/browse.html?preview=sample`; existing sample-browser tests now opt into that mode.
- Listing details show only API-whitelisted facts, filed check outcomes, all-in estimate lines, and their provenance. The UI does not show home-level map pins, claim passport eligibility, or offer visit/payment/escrow actions.

## Verification and trust boundary

The endpoint is public because it returns active catalogue records only through the typed public card whitelist; tests assert that addresses, coordinates, society names, seller IDs, and owner IDs do not escape. Filed checks are ledger entries, not independent third-party verification. Cost figures are estimates from the configured reference pack, not quotes. A currency mismatch is displayed rather than converted.

No listing feed, photos, registry service, passport rules service, map location permission, video-viewing provider, escrow partner, or payment integration was added. Empty live inventory remains an honest empty state.

## Known limitation

The endpoint filters and slices after `collect_inventory()` reads and aggregates the active inventory. The HTTP response is bounded, but the database work is not yet bounded by page size. Move filtering/pagination into the query/service layer before inventory volume makes the full aggregation costly; do not treat this initial slice as a scale benchmark.

## Test coverage

- Backend: filters, pagination without duplicate rows, listing-ID lookup, empty results, cost provenance, and public-field privacy.
- Browser: API data and detail cost consistency, server-side search/paging, empty and failed API states, demo labeling, and explicit preview access.
- Existing sample design-system and buyer-journey browser tests remain attached to the explicit preview query.

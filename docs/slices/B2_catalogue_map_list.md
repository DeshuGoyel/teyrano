# Slice B2 — Catalogue map/list bridge

Status: implemented locally on `slice/P-prod-release-safety`; no schema change, push, or deployment.

## What this slice does

The live buyer catalogue links to the existing public market map. The map's market list and city markers come from `GET /api/v1/markets/map`, which aggregates ACTIVE catalogue rows by city and uses a curated, approximate city-centre coordinate only when one exists. Cities without a curated centre stay in an unplaced list with no pin. City links carry both city and country/region code back to the catalogue, where that code remains visible and editable as a filter.

The map and its metadata describe a database catalogue snapshot, not comprehensive market coverage or real-time availability. The endpoint's `snapshot_at` is the time the aggregation was read; it is not a listing-provider update timestamp. The 45-second page refresh is a refresh check, not a live-availability guarantee. A sample snapshot remains visibly labelled.

No home-level pin, area derived from home coordinates, listing feed, provider, coordinate field, or permission was added. Public listing cards continue to omit exact property coordinates and addresses. The map uses public, curated city geography rather than the `Property.geo_lat` / `geo_lng` fields.

## What the map does not establish

- A marker means the catalogue database returned ACTIVE listing records for that city at the read time. It does not mean that the city's wider housing market is covered, that a home is currently available, or that a home is near the marker.
- An empty or unmapped city list is not evidence that a market has no homes. It only describes the catalogue and the current curated-centre table.
- Recorded check counts are ledger entries, not independent verification.
- A city-centre point is approximate public geography, not a property coordinate or a disclosed home location.

## Requirements before extending the map

1. **Authorized inventory and location basis:** an authorized source for each listing and an explicit, recorded permission/legal basis for publishing any location more precise than a public city name. No third-party portal scraping.
2. **Coordinate provenance:** a trusted source, accuracy/precision metadata, and market-specific legal/privacy review. Missing or unapproved coordinates must produce an unplaced result, never a geocoded guess.
3. **Disclosure and re-identification controls:** an approved location precision (for example a broad area rather than a point), a privacy threshold/aggregation policy for sparse listings, and a rule that exact address and precise coordinates remain private unless the product's reviewed permission explicitly allows a safer, limited disclosure.
4. **Narrow public API contract:** a typed, field-by-field allowlist and tests proving that address, owner/seller identity, and private coordinates cannot leak through cards, map payloads, or build snapshots.
5. **Map service readiness:** the map uses a configured tile URL and attribution (the code's default is OpenStreetMap); each deployment must confirm permitted use, availability expectations, and fallback. A working tile URL alone is not a listing-data source.
6. **Freshness before any real-time claim:** an authorized provider that supplies availability changes and source timestamps, a defined polling/event cadence, stale-data handling, and tests for provider failure. Until then, call the result a catalogue snapshot.
7. **Global readiness without narrowing scope:** track inventory authorization, legal basis, location precision, map coverage, and data freshness separately per market. Do not infer global coverage from the curated-city table or a few connected markets.

## Verification

- `backend/tests/test_markets_map.py` covers approximate curated coordinates, unplaced cities, and private-field exclusion.
- `frontend/e2e/market-map.spec.ts` covers snapshot wording, empty state, unplaced/no-pin behavior, sample labeling, service failure, and map-to-city-catalogue links.
- `frontend/e2e/buyer-live-catalogue.spec.ts` covers the catalogue-to-map link.

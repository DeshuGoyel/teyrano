# Slice B3 — Device-local shortlist and comparison

Status: implemented locally on `slice/P-prod-release-safety`; no schema change, push, or deployment.

## What this slice does

- Buyers can save or remove a public catalogue home from a result card or its detail view.
- The shortlist is browser-local, stored under `teyrano:buyer-shortlist:v1`. It persists only a bounded list of validated public listing IDs—no title, price, search history, account ID, or private home data. It does not sync to another browser or device.
- Opening the shortlist refreshes each saved ID with the existing read-only `GET /api/v1/markets/catalogue/search?listing_id=…` endpoint. It does not present a cached listing as current when refresh fails.
- A saved ID absent from the active catalogue is described as absent from the current catalogue, not sold. The saved ID remains until the buyer removes it.
- Buyers can select two or three currently listed homes for side-by-side comparison. The table shows listed prices, the existing all-in estimates, property type, bedrooms/bathrooms, carpet area, recorded check outcomes, price per square foot, and each response's catalogue snapshot time.

## Trust and privacy boundaries

- No backend write, account storage, database table, migration, third-party service, new data feed, or provider integration was added.
- The comparison never converts currencies, ranks unlike currencies, says a buyer is eligible, or treats a catalogue snapshot as a real-time availability guarantee.
- Recorded checks remain ledger entries, not independent verification. Cost values remain estimates, not quotes. A currency mismatch remains explicitly unconverted.
- Public listing details are fetched through the existing field-whitelisted catalogue response. Exact home addresses and coordinates are not used.
- If browser storage is blocked, the UI reports that the requested change was not saved.

## Tests

- Unit tests cover safe ID validation, duplicate removal, the storage bound, malformed storage, toggle behavior, and storage errors.
- Browser tests cover save and reload persistence, ID-only storage, refresh by listing ID, cross-currency comparison, the three-home cap, a stale ID that can be removed without a sold claim, and a 360px comparison viewport with contained horizontal scrolling.
- The existing backend catalogue contract is unchanged; this slice adds no API route or schema.

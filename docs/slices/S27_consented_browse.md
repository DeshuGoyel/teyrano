# S27 — browse uses GET /api/listings

Branch: `slice/s27-consented-browse`, based on S26 commit `d093cbc`.

## Scope and plan

1. Remove the sample-preview switch from the browse entry, preserving source
   fixtures used by other modules/tests rather than publishing them through browse.
2. Replace browse/search data reads with the exact unversioned consent-only contract.
3. Add loading, exact empty/error copy, actual source/check/date fields, and pagination.
4. Replace retired sample/search journeys with contract tests and preserve unrelated
   detail, shortlist, collection, estimator, marketing and console journeys.

## Implementation

- `authorizedListings.ts` fetches only `/api/listings` for browse results. It supports
  the configured API host without appending the older `/api/v1` prefix. Page size is
  20; country, city and page are forwarded. Malformed/non-OK responses fail visibly.
- `AuthorizedBrowse.tsx` renders API items with title, original-currency price,
  city/country, explicit source, update timestamp, `Kya check hua`, and the stated
  availability. Empty checks never become inferred checks or a blanket badge.
- Both direct query URLs and hash search URLs work. Existing map links using
  `country_code` are translated into the new API's `country` parameter. Applying
  filters resets pagination; browser history retains previous filters.
- An accessible spinner appears while loading; obsolete requests are aborted and
  cannot overwrite newer results. Loading/error transitions clear previous cards.
- Exact empty/error messages are selected from `empty_reason` or request failure:
  `Abhi koi authorized listing nahi hai.`,
  `Is filter par kuch nahi mila — filters badlein.`, and
  `Data load nahi hua, retry karein.` Retry requests the same real endpoint.
- Page controls use response `page` and `total`. Existing browser-local Save actions
  and links to the existing detail route remain available for returned listing IDs.
- `?preview=sample` no longer selects a sample application. The old `/dev/ui` sample
  showcase route is not mounted. The router is separated from sample-dependent state;
  the built browse bundle contains no former sample listing IDs/titles/artwork.

Existing detail, cost, shortlist and collection pages keep their existing contracts.
No unrelated production page or backend endpoint changes in this slice. Sample source
files remain available for their other consumers but are absent from browse rendering.

## Tests and validation

- Frontend unit tests: **147 passed**.
- Complete browser suite: **182 passed**, 3 conditional inventory cases skipped.
- New browse journeys cover both empty reasons, valid cards, explicit/unknown
  availability, loading, HTTP/network/malformed errors, retry, filter/page forwarding,
  history, stale responses, removing old cards after failure, and map-link compatibility.
- Sample-preview journeys now assert there are no sample listings/artwork even when
  old preview URLs are used. Accessibility/keyboard/layout tests cover 1280px and 360px.
  Existing detail/shortlist/collection tests use a test-only adapter for their browse
  entry fixtures; that adapter is not imported by production code.
- Lint, TypeScript/Vite build, design audit (0 findings), SEO audit (0 failures), and
  `git diff --check` passed.
- Unstubbed local browser smoke through the Vite proxy reached `/api/listings` and
  received HTTP 200 with `items:[]`, `total:0`, `no_authorized_listings`. The exact
  empty message appeared, no cards or JavaScript errors occurred, and 360px had no
  horizontal overflow. No fixture data was added to that database.

No push or deployment was performed.

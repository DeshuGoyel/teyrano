# S36 — Recover the supplied buyer tools patch

User supplied a 53,868-byte pasted Git diff after the handover gap audit. Base:
9e335dd, the remote auth/map fix already present on staging. Working branch:
slice/s36-buyer-tools-patch. Deployment destination remains slice/s32-cloudflare-staging.

Plan: inspect all hunks; normalize CRLF patch transport; apply on the current source;
repair malformed HTML; review the rent model and privacy semantics; test calculations,
routes, mobile/accessibility, real empty/error states and full regression suites;
push only the tested staging update. No data, model, migration or API contract change.

The 12-file patch supplies BuyerToolsHub, a buyer-input rent-vs-buy comparison,
calculator labels/session reset, home/console navigation and browser/unit tests.
It does not contain a Supabase Storage adapter, requirement matcher, viewing request
lifecycle, issue-report queue or a7856c9. Those remain outside the recovered source.

Repair: source CSS had been appended after </html>; move it inside the existing
style element so no stylesheet text renders into the page. Keep the real consent-
only AuthorizedBrowse endpoint and its error/empty states unchanged. The new hub
explicitly names unavailable actions instead of presenting fake working controls.

Calculation: compare flat buyer-entered rent plus renter costs with entered one-off
and ownership costs plus amortized loan interest during the chosen period. Principal
and down payment are excluded from cost (equity); loan interest stops at the loan
term. No implicit taxes, property returns, rent growth, FX or legal eligibility.
Clarify that opportunity cost is not modeled. This is not a buy/rent recommendation.
Inputs stay in page/app memory; no new API, storage persistence or outbound provider.

The supplied iterative amortization over-counted interest at the allowed 100%/100-year boundary: payment minus interest lost principal repayments to floating-point cancellation. A regression test reproduced that mismatch. Replace the loop with a discounted remaining-balance formula using log1p/expm1; it reconciles full-term interest, avoids exponential overflow and retains tiny-rate precision.

Added boundary tests cover all-cash purchases, holding beyond loan maturity,
non-finite inputs and period limits alongside the supplied amortization/browser
privacy checks. Existing 9e335dd auth/map changes are preserved.

Verification results will be recorded after checks finish. Historical counts from
other sessions are not treated as current execution evidence.

Regression selector updates: the supplied patch renamed Shortlist to Saved homes,
added Buyer tools beside Buy, and added an informational list to the hub. Update the
old collection link selector, make Buy exact, and scope checks_done assertions to
the listing article. No verification assertion or browser check was disabled.

Final execution: **571 backend passed**, two dependency deprecation warnings;
**195 frontend unit passed**, **201 browser passed**, three conditional inventory
skips. The complete browser suite was rerun against the final stable-formula bundle.
Lint, TypeScript/Vite build, design/SEO audits (zero findings/failures), actionlint,
fresh SQLite upgrade and single head 026_merge_branch_histories passed. Inventory
snapshot remained empty; no seed or sample listings were published. No API change,
so existing OpenAPI remains unchanged. Wrangler 4.164.0 dry-run passed; it does not
prove a hosted deployment. Browser mobile calculation at 390px had zero horizontal
overflow. No account, payment, email or hosted data writes were made by this slice.

Live feature URLs after the staging deployment finishes:
- `/browse.html` — buyer tools hub above the consent-only catalogue.
- `/browse.html#/costs` — buyer-input purchase and rent-vs-buy calculator.
- `/` — navigation and hero links to those tools; illustrative eligibility notice.

# Slice B4 — Global buyer cost and budget estimator

Status: implemented locally on `slice/P-prod-release-safety`; no backend, schema, migration, push, or deployment change.

## What it does

- Adds a `#/costs` estimator route to the live buyer catalogue and a primary-navigation link. Listing detail pages can prefill only the public listing price and its currency code.
- The buyer enters any extra one-off costs, down-payment percentage, annual interest rate, loan term, optional monthly costs, and optional monthly housing budget.
- Outputs remain in that one entered currency. The estimator performs no FX conversion and has no country defaults, tax/fee schedules, eligibility verdict, or inferred interest rate.
- Calculates down payment, loan principal, fixed-rate monthly principal-and-interest payment, entered costs, estimated upfront cash, monthly housing outflow, estimated loan interest and purchase outlay. A budget comparison says only whether the estimate is within or above the buyer's own entered budget.
- Buyer-entered cost, financing and budget assumptions use component state only; they are not sent to an API or written to browser storage and are cleared on reload. Opening the estimator from a listing may put that listing's public price and currency in the in-app URL for prefill. Optional cost fields left blank are transparently treated as zero.

## Trust boundary

All values are estimates from the buyer's assumptions, not a quote, lender decision, legal/tax advice, or buying-eligibility determination. The purchase-outlay figure includes the purchase price, one-off costs the buyer entered, and estimated loan interest; it excludes other monthly costs. The UI shows the formulas and these exclusions beside the result.

The existing server-provided reference estimate on catalogue cards and the sample preview's illustrative cost code are unchanged; neither is used as a personalized estimator input.

## Tests

- Unit tests cover zero-rate and amortized repayments, budget differences, currency isolation, and invalid-input rejection.
- Browser tests cover the live route, entered assumptions and outputs, one-currency display, no API call or storage of financial inputs, clearing on reload, and contextual price/currency prefill.

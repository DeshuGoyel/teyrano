# Slice B5 — Personal ranking and private offer planning

Status: implemented locally on `slice/P-prod-release-safety`; no backend, schema, migration, push, or deployment change.

## What this slice does

- Buyers can manually move saved homes up or down in a personal priority order. The order is a private preference, not a Teyrano recommendation, market rank, or value score.
- For a refreshed saved home, buyers can keep one planned amount and an optional planning note. The amount is tied to the currency code on the current public catalogue response; the UI does not convert or compare draft amounts across currencies.
- If the listing's currency changes, the old draft remains labelled in its original currency, the amount field is cleared, and the buyer must enter a new amount in the refreshed currency to replace it.
- If a saved ID is absent from the active catalogue, the current price, currency, and availability are treated as unknown. An existing draft can be reviewed or cleared, but is not displayed as a current offer for a live listing.
- The ranking and drafts are stored in browser local storage under `teyrano:buyer-private-plan:v1`. They are not sent to the API, sellers, agents, or another service, and are not synced to another browser or device. Removing a home from the shortlist also removes its local ranking and draft when browser storage permits.

## Trust and privacy boundaries

- A planned amount and note are private planning data only: not a submitted bid, legal offer, or commitment. There is no seller messaging, offer submission, negotiation workflow, backend write, payment, or external side effect.
- Browser local storage is not an encrypted vault. Someone with access to the same browser profile may be able to inspect the saved data; the UI says so explicitly.
- The shortlist still stores only listing IDs, while the separate plan key stores bounded IDs, user-entered amounts, currencies, and notes. Inputs are validated and bounded before storage.
- Catalogue data is refreshed through the existing read-only listing lookup. Failed refreshes do not present cached listing details as current. A catalogue snapshot is still not an availability guarantee.
- Currencies remain separate. A currency change is surfaced rather than silently converting or reusing the old amount under the new currency.

## Tests

- Unit tests cover input validation, currency separation, bounded local storage, rank changes, shortlist reconciliation, clearing, malformed storage, and browser-storage failures.
- Browser tests cover manual rank persistence, private draft persistence without a POST or seller message, currency-change handling, and 360px layout containment.

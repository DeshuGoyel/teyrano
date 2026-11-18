# S31 — Repair the six real-backend workflow failures

User explicitly requested all six failures from the 17 November workflow audit
be fixed. Work is local on `slice/s31-workflow-repairs`; no push/deploy.

Plan and scope: (1) require ACTIVE inventory for buyer save/inquiry/offer and
saved reads; (2) initialize real empty CRM pipelines and repair old-workspace UI
setup; (3) refuse unsupported cost rules throughout the shared service and show
unavailable costs without breaking catalogue/map reads; (4) refuse mock report
generation; (5) add regressions and rerun full suites and isolated real workflows.
No tables or migrations change. Existing source fixtures remain in the repo.

## Behavior changes

- Buyer save/inquiry/offer returns 404 for DRAFT, WITHDRAWN and other non-ACTIVE
  states before writes. Existing saved rows cannot disclose withdrawn inventory
  through list, status, notes or comparisons. Deleting one's old bookmark remains
  possible. The AI inquiry executor shares the guarded inquiry service.
- Email registration, Google new-account workspace creation and explicit new
  workspace creation initialize an empty sales pipeline with stages. No fictional
  contacts or leads are seeded. Existing workspace users can create the missing
  pipeline as part of their explicit Add lead action. A setup failure stops before
  contact/lead writes; the existing API permission checks still apply. Pipeline
  creation is covered by the parent audit event or the pipeline API audit event.
- Unsupported acquisition-cost jurisdictions raise a typed rule-unavailable
  exception, returned as 422 `unsupported_charge_rules`, not generic 4%/1% charges.
  Inventory/card costs use `total: null`, `tds_withheld: null`, empty charge lines
  and explanatory provenance. The map/catalogue still loads. The frontend never
  formats a null total as zero; valuation may keep its price estimate with
  `all_in_cost: null`. Server comparison cannot synthesize unsupported totals.
  Existing India reference/state/default calculations are retained as references,
  not newly legally approved tax rules. Unsupported server cost comparisons now
  return the explicit rule-unavailable error.
- A mock AI provider returns 503 for report generation and creates no Report row.
  A configured successful provider can still create a report. Provider outage
  tests remain in place. Report copy describes metadata/task inputs accurately.

## Regression coverage and fixture corrections

New backend regressions cover DRAFT/WITHDRAWN buyer actions and absence of their
side effects; saved-read/notes/compare behavior after withdrawal; real empty
workspace pipelines; unsupported country codes; mock report refusal and zero
stored reports; successful provider path; and nullable unsupported inventory costs.
New browser regressions exercise missing-pipeline creation order and its failure
without orphan contact writes. A unit test proves missing costs do not become zero.

Old transaction tests created DRAFT listings but described them as active. Their
fixtures now explicitly seed synthetic ACTIVE rows before testing public-inventory
transactions. Application publish gates remain unchanged and tested. Report
read/export isolation tests explicitly seed existing reports rather than generating
mock analysis. The three/four-home comparison-count fixture uses supported India
cost rules; unsupported rules receive their own negative coverage.

## Real runtime verification

An independent temporary SQLite runtime used development mode, no demo checkout,
mock AI, no SMTP/payment credentials and synthetic accounts only. The six original
failure assertions pass: draft inquiry, offer and save are 404; a fresh workspace
has a usable pipeline; unsupported tax rules return 422/no total; mock report
generation returns 503. The wider API harness passed 49/49 observations.

The old audit had 56 observations. Six downstream transaction-mechanics steps are
no longer reachable after the deliberately attempted private-draft offer is
correctly refused. One redundant pipeline-creation setup request is unnecessary
now that registration initializes it. Successful ACTIVE-inventory transaction
mechanics remain covered by the backend suite; the change in harness count is not
an assertion that these steps ran on the fixed private-draft path.

Real Chromium (no API interception) also passed sign-in, task persistence, memory
persistence, new-workspace lead creation/reload and no-provider report refusal
with the empty report list retained. Screenshots and machine-readable evidence
are saved under `/workspace/output/workflow-repairs`.

## Remaining scope boundaries

The legacy public ACTIVE-only read versus consent-only `/api/listings` distinction
from the audit remains a separate release gate. These six fixes do not establish
consent parity for all older public routes, a correct frontend CSV export, live
external providers, legal approval or production readiness. No real email/payment
or customer record was used to validate these repairs.

## Final validation

- Full backend: **547 passed, 0 failed**, two dependency deprecation warnings.
- Frontend unit: **148 passed**; browser: **190 passed**, three conditional
  inventory skips. Lint and TypeScript/Vite build passed.
- Design audit: zero findings; SEO: zero failures; actionlint and deploy-shell
  syntax passed. OpenAPI copies refreshed and matched. Single Alembic head 023;
  clean SQLite upgrade and empty inventory generation passed.
- Original six failed expectations: **6/6 pass** against the isolated running
  backend. Wider real API checks: **49/49 pass**, with the count change explained
  above. Five real-browser workflow observations passed without API stubs.

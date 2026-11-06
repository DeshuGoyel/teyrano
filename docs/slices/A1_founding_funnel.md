# A1 — Founding-seat application funnel

Done 2026-10-29 on branch `feat/founding-seat-applications` (off `master`),
ff-merged to `master` as `335ceaf`. 13 files, +720/−12.

This turns `public/founding50.html` from a static pitch into a real intake: an
agent can apply for a Founding seat, the submission lands in the database, and a
platform operator reads it in the admin console. No email vendor and no CRM
dispatcher is required for the funnel to be honest — an application is stored, not
merely forwarded to an address nobody watches.

## What changed, by layer

### Schema
- `backend/alembic/versions/018_agent_applications.py` (+62): table
  `agent_applications` (id, full_name, agency, email, phone, city, country_code,
  plan `[seat|agency]`, rera_id, notes, status `[new|contacted|accepted|rejected]`,
  created_at). Anonymous — deliberately **no user FK**, because an applicant is not
  yet an account. Single Alembic head holds (verified: `018_agent_applications (head)`).
- `backend/app/models/agent_profile.py` (+34) and `backend/app/schemas/property_os.py`
  (+57): the model and the field-validated request/response schemas.

### API
- `backend/app/api/v1/agent_profiles.py` (+92):
  - `POST /agents/founding-apply` (public): a honeypot field `website` is silently
    accepted and never stored; a duplicate email inside 24h returns **409**; the
    response is `{id, status:"received", next_step:"We call within 2 working days"}`;
    the write is audit-logged.
  - `GET /agents/applications`: behind the existing platform-admin dependency, so
    only an operator lists the queue.

### Tests and auth policy
- `backend/tests/test_agent_applications.py` (+163): happy path, field validation,
  the honeypot (a bot that fills `website` still gets the success envelope, so a
  scraper learns nothing), the 24h duplicate, and the admin-auth boundary.
- `backend/tests/test_route_auth_policy.py` (+6): `("/founding-apply")` added to the
  PUBLIC_ALLOWLIST with its justification, so the public route is a named exception
  rather than an accidental hole.

### Console and public
- `frontend/src/components/views/AdminSettingsView.tsx` (+96): a "Founding
  applications" panel with distinct loading/empty/error states and a page heading.
- `frontend/public/founding50.html` (+63): `send()` posts to the real endpoint with
  honest submitting / success / failure states; a failure shows the mailto fallback
  rather than reporting a send that did not happen. The `index.html` agents CTA now
  points at `/founding50.html#apply`, with the bare mail draft demoted to secondary.
- `frontend/e2e/public-founding.spec.ts` (+125): the received/duplicate/bot/failure
  states and that the home CTA routes to the form, not a mail draft.

## Honesty notes
- The `next_step` string "We call within 2 working days" is a **company promise**,
  not a system claim; the code stores the row and never says a callback was made.
  The success copy is derived from the HTTP result, not from an imagined outreach job.
- Absent credentials are a refusal: there is no WhatsApp/dispatcher side effect in
  this funnel, and none is implied. An application is received and queued, nothing more.
- The honeypot is real anti-abuse, not theatre — filling `website` yields the same
  envelope as a human, so a bot cannot tell it was caught and the row is never stored.

## Gate table (re-measured at `master` HEAD `e439c7c`, 2026-10-29)

| Gate | Result |
| --- | --- |
| `test_agent_applications.py` | 6 passed |
| `test_route_auth_policy.py` | passed (with W1 journey file, 9 combined) |
| `e2e/public-founding.spec.ts` | 5 passed |
| Alembic heads | 1 (`018_agent_applications`) |
| Full backend suite | 368 passed |
| L3 deep review | 0 findings |

## What this slice did NOT claim
It is an intake funnel, not a live outreach pipeline. Nobody is auto-emailed, no
seat is auto-granted, and "contacted / accepted / rejected" are operator-set statuses
on a queue an operator must actually work — the code only guarantees the application
is captured and auditable.

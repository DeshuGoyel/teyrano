# W1 — Complete working workflow (make every journey run end-to-end)

Done 2026-10-29 on branch `feat/complete-workflow` (off `master`), ff-merged to
`master`. Two commits: `e2bfed7` (public cost panel wired to the real endpoint)
and `2db0a05` (deal-room messaging, CRM booking and the workflow journey). 6 files
in the headline commit (+1134/−22).

The survey that opened the build found the honest state: no console view imports
`mockApi` (all call `apiClient`; the mock layer is an opt-in fallback only), auth
exists, and `POST /deals/rooms/{id}/messages` is a real route — but the DealRoomView
input still said "not wired yet". This slice closes exactly that gap: the journeys
now run against the real endpoints, and the demo market is populated so the whole
chain is visibly occupied rather than an empty shell.

## What changed, by layer

### Console — deal-room messaging and booking
- `frontend/src/components/views/DealRoomView.tsx` (+133): the message composer is
  wired to the existing `POST /deals/rooms/{id}/messages` and the transcript to the
  matching list call. The "not wired yet" placeholder is gone. Loading, empty and
  error states are each distinct, and every message renders its provenance badge
  (ai-honesty rule 3: `ai_generated` + model, or "unknown" for predating rows).
- `frontend/src/components/views/RealEstateCRMView.tsx` (+199): booking a visit
  creates a real CRM lead; the lead→visit→deal linkage is driven by the backend,
  not by local component state that vanishes on reload.
- `frontend/src/services/apiClient.ts` (+59): the deal-room message list/send
  methods the views call.

### Seed — one coherent, self-announcing market
- `backend/seed_dev_workflow.py` (+290): a single Dubai + Mumbai market with ACTIVE
  listings, an agent profile, a lead, and a deal room at a mid stage with a co-broke
  and a review, so every step of the journey is visibly populated. The seed announces
  itself through the existing `demo` flag — no unbacked claims (rule 10).

### Backend journey proof
- `backend/tests/test_workflow_journey.py` (+191): proves the journey's endpoints
  work for an authenticated party via **object-derived membership**, not just that
  `get_current_user` resolves — a party who is not a room member must not read or
  write it.

### End-to-end journey
- `frontend/e2e/workflow-journey.spec.ts` (+284): sign in → browse → open a home →
  all-in cost → file a lead → book its visit → deal-room message round-trip. Each
  API is stubbed with the **real response shape** and the chain of state is asserted;
  zero `pageerror`.

## Honesty notes
- A control with no backing route is gated with a caption, never given a fake
  success. The cost panel (`e2bfed7`) moved from local arithmetic to the real
  all-in-cost rules endpoint; the estimate stays labelled "Estimate — verify before
  paying", which is what the rules actually produce.
- The deal-room transcript shows provenance per message. A canned paragraph and a
  model answer are not rendered identically.
- The seed does not claim a live market: it is the demo flag saying so.

## Gate table (re-measured at `master` HEAD `e439c7c`, 2026-10-29)

| Gate | Result |
| --- | --- |
| `test_workflow_journey.py` | 2 passed |
| `e2e/workflow-journey.spec.ts` | 1 passed |
| Full backend suite | 368 passed |
| design_audit | 0 findings |
| seo_audit | 0 failures |
| L3 deep review | 0 findings |

## What this slice did NOT claim
It delivers a fully working pilot workflow. It does not assert that any external
vendor (payments, registry, comms) is live — those remain gated, and the workflow
journey exercises the platform's own state machine, not a real money movement.

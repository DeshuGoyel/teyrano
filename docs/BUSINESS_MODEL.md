# Teyrano business brief — confirmed design, pilot-gated revenue

Updated 19 November 2026 (India time). This is the current business-design brief.
It records the six choices supplied by the founder, not an activation of billing,
a price list, a legal opinion, or evidence of paying customers. Historic design
reference calculations do not override this brief. Fees, percentages, subscription
prices and billing dates have not been agreed here.

## Confirmed direction and activation conditions

| Choice | Business design | What must be true before charging |
|---|---|---|
| Agent/team subscription | Charge for useful company lead-management/CRM tools; core buyer discovery/tools remain free. Do not promise a quantity of leads or exposure. | Complete the supply/inquiry pilot, demonstrate the actual tool workflow, test willingness to pay, and separately approve price, entitlement, cancellation and renewal terms. CRM value can exist before marketplace traffic; that value needs its own evidence. |
| Successful-deal fee | Retain a transaction-linked commercial stream as future intent. No commission rate or automatic charge is approved. | Establish lawful eligibility for the particular market and activity, any required licensed-party arrangements, disclosed fee payer/trigger, contract and independently evidenced completion. Teyrano remains a technology platform and does not hold customer funds. If the structure requires Teyrano to act as a broker, redesign or leave the stream inactive. A platform label alone does not settle the law. |
| Legal/document coordination fee | Arrange a clearly scoped service through an eligible professional partner; distinguish the partner's work from platform coordination. | Verify the actual partner and market scope, contract, responsibilities, customer consent, price/refund terms, and lawful fee-sharing/disclosure. No clean-title, ownership or legal-outcome guarantee; an uploaded file or review status is not professional legal clearance. |
| First five pilot listings free | Waive the Teyrano listing fee for the first five agreed pilot listing slots. Keep the same consent, publication and factual-check standards. | Record actual participants and written pilot terms. The earlier 60-day duration remains proposed until expressly agreed. No automatic paid renewal, guaranteed leads or manufactured checks. |
| Free core buyer features; global product vision | Keep core buyer discovery/tools free as product direction; plan for global cross-border use. | Describe live inventory and services only for markets/capabilities backed by actual readiness evidence. No claim of worldwide live coverage, and no arbitrary single-corridor restriction. Define the free feature boundary before any commercial rollout. |
| Paid promotion/bid-rank | Clearly label paid placements Sponsored and keep them separate from organic discovery. Payment cannot buy a factual check or trust badge. | Prove organic results/order are invariant to bids, budget, subscription or sponsorship. Review every relevant API/UI, isolate paid placements with consistent labels, and validate consent, price, placement, expiry/refund and billing terms. This separation is not yet true across all catalogue surfaces. |

Commission, coordination and promotion are future activation choices, not current
revenue evidence. Comparisons with named competitors in the supplied assessment
have not been independently researched for this update; they do not establish
Teyrano's demand, legality, margins or product/market fit.

## Execution order and evidence

1. **Prepare the real workflow.** API-backed browse and private owner/agent
   onboarding exist in code. The last hosted check did not confirm the newest
   deployment. Complete hosted checks and real private-storage setup before real
   documents are uploaded. Keep an honest empty catalogue until reviewed,
   consented inventory actually exists. Do not describe browse as still requiring
   a sample-to-API implementation: that code work has already been done.
2. **Supply pilot.** Target five real consented ACTIVE listings, ideally one each
   from five actual owners/agents under the existing five-provider pilot. Record
   listings and distinct providers separately; neither count substitutes for the
   other. Record the permission, private evidence reference, human publication
   decision and public read-back. The register currently contains no supplied
   providers. Availability remains unknown unless explicitly stated. Only actual
   recorded checks appear; free status changes none of these rules.
3. **Inquiry pilot.** Run ten separately identified, permissioned test inquiries
   end to end. For each, record the actual channel, request id, submission time,
   intended recipient, recipient access/acknowledgment and substantive response
   time/outcome. A DB notification or a success response proves neither recipient
   receipt nor an agent reply. The viewing workflow can test viewing requests;
   it is not evidence of every possible lead/inquiry channel. Email/SMS/calendar
   delivery must not be claimed from in-app records. Test failures stay in the
   record, including timeouts, missing responses and duplicate requests.
4. **Response target.** Aim for a substantive agent response within 30 minutes
   during mutually agreed staffed hours, recording timezone and out-of-hours
   cases. This is a pilot target, not a public SLA or measured result. Report
   the actual response distribution, target compliance and non-responses across
   all ten attempts. Do not silently replace failed attempts with successes.
5. **Demand and commercial review.** Review the evidence before activating any
   revenue stream. Ten synthetic/test inquiries establish a workflow exercise,
   not organic demand, ten real buyers, conversion, a 30-minute guarantee or
   willingness to pay. Gather separately permissioned real-buyer engagement and
   provider feedback, test a concrete CRM price/value proposition, then explicitly
   decide whether to activate an eligible stream. Passing the pilot does not
   automatically activate billing or waive other release/market gates.

Use a private pilot ledger with these minimum fields:

| Record | Required fields |
|---|---|
| Supply | Private provider reference, listing id, permission/review references, free-slot terms, publish/revoke read-back, last reconfirmed date |
| Inquiry | Request id, synthetic/real label, channel, recipient reference, submitted/acknowledged/responded UTC times, staffed-hours flag, outcome, failure reason |
| Commercial review | Tool use/feedback evidence, proposed price and payer, willingness-to-pay evidence, relevant market/partner review, activation decision and date |

No real providers, permissions, buyer demand, response-time results or commercial
activation are established by this document. Do not fill missing evidence with
examples or mark targets as achieved.

## Optional streams

After the main pilot, consider one small **qualified-lead-fee experiment**, if it
is lawful and a participating agent agrees in advance. Before running it, agree
what counts as qualified: buyer-supplied requirement and budget/currency, location,
timeframe, permission to share the necessary contact details, and an agent's
acceptance criteria. Define deduplication, disputes/refunds, minimal data retention
and the exact charging event. An inquiry or notification alone is not a qualified,
billable lead; never sell/share buyer details without the required consent.
No lead price or paid experiment is activated here.

Referrals and concierge remain backlog candidates for review after at least six
months of operating evidence; that is a review horizon, not a delivery promise.
Transaction volume, partner capacity and lawful arrangements must support them.

## Current implementation boundaries

- `GET /api/listings` and browse use consent-filtered real API data, without a
  sample fallback. That endpoint orders by update time/id and does not use bids.
- Legacy `GET /api/v1/listings/` currently applies `promoted_rank` before its
  secondary sort (`backend/app/api/v1/listings.py`). Therefore, the broad claim
  "organic ranking is independent of paid bids everywhere" is not established.
  Paid/organic separation remains an explicit promotion activation blocker.
- Private owner/agent onboarding accepts draft details, private files and a human
  review. Application approval does not create or publish a public listing.
- Private viewing requests, moderation reports and in-app notifications exist.
  Real provider responses, marketplace acquisition and revenue have not been
  demonstrated by the local automated suites. Notification email is unimplemented.
- Checkout, wallet, promotion or deal-room code is not evidence of operationally
  ready payments, funds custody, transaction closing or an activated fee model.
  This document does not enable, disable or otherwise change those code paths.

For delivery details and outstanding release gates see
[launch readiness](LAUNCH_READINESS.md), [pilot kit](AGENT_PILOT_KIT.md) and
[private storage/onboarding](PRIVATE_STORAGE_ONBOARDING.md).

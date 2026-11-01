# Backlog — slices S00–S27

Status is from the K1 inspection (2026-10-31), measured against the **actual
FastAPI/SQLAlchemy stack**, not the prompt pack's assumed Supabase schema. The
pack's table names (`profiles`, `checks`, `tax_rules`, `agencies`, `events`,
`feature_flags`, `notifications`, `consents`, …) do **not** exist here; where the
product capability already exists under another name it is mapped below.

Legend: **Exists** = capability + data + test present · **Partial** = some of
UI/API/DB present, gap named · **Missing** = not built · **Blocked** = needs an
external contract (escrow partner, KYC provider, registry feed, live LLM key,
messaging BSP) before it can be honest.

| Slice | Title | Status | Where it lives / what's missing |
|---|---|---|---|
| S00 | Foundations & guardrails | **Partial** | Env/middleware/health/CI/typecheck exist; `.env.example` now documents every `config.py` setting. Done 2026-10-31: `audit_logs` hash-chain + append-only + `GET /admin/audit/verify` (AC3), public DTO whitelist, go-live gate, structured 404/500, honest+bounded rate limiter, eslint (`npm run lint`, 0 errors), Vitest units (`npm run test`) and Playwright journeys (`npm run e2e`, built bundle, 28 tests). Gaps: no `feature_flags`, no `events` table; e2e covers the sign-in gate, the public page, the Privacy tab, the assistant console and the console drawer navigation at 360px, not every console view. |
| S01 | Sign-in, profile & onboarding | **Partial** | `auth` router: email+password JWT, refresh, lockout, forgot/reset, `/auth/me`. Gaps: no email-OTP/Google sign-in; no `profiles` onboarding fields (citizenship, cities, budget, locale, opt-ins); role is buyer/owner/agent concept not enforced as one enum. |
| S02 | Agency & agent licence verification | **Partial** | `agent_profiles` + `AgentTier` + `verification_records`; agent publish exists. Gaps: no `agencies` (licence RERA/DLD, pending/approved/rejected, expiry) with admin decision + "unverified can't publish" gate. |
| S03 | Search & browse listings | **Exists** | `listings` + `search_engine` (filters, autocomplete, trending, wanted, voice). Public payload now proven to carry no seller id/contact, exact address, geo or building name (test `test_guardrails_public_audit_publish.py`); active-only + cursor pagination in place. |
| S04 | Map view | **Partial** | Map UI in `index.html`; backend bbox filter not confirmed. |
| S05 | Listing detail & 7-check panel | **Exists/Partial** | `properties/{id}/verify`, `verification_records/events`, `verifications/*`; 7-check panel renders in `index.html`. Gap: expiry/"re-check due" + canonical-slug 301 not fully wired to API. |
| S06 | Rules registry, true cost & "Can I buy?" | **Partial** | `ai/all-in-cost`, `country_packs` service, `fx_rates` router exist. Gaps: no versioned `tax_rules` table w/ draft/approved/retired + admin editor; "we don't have rules yet" fallback not enforced. |
| S07 | Saved homes | **Missing** | no `saves` table / heart endpoints. |
| S08 | Visit booking | **Partial** | `crm/site_visits` (agent-led). Gap: buyer-facing `visits` state machine (requested→confirmed/…) w/ dual-timezone + transitions 409. |
| S09 | Offers & counter-offers | **Exists** | `offers` + `OfferStatus`, `deals/offers/*` counter/respond, deal rooms. Confirm one-active-offer-per-listing + expiry job. |
| S10 | Listing creation wizard & photos | **Partial** | listing create + `property_media`. Gaps: EXIF strip, duplicate-photo/address flags, permit-required-on-submit rule. |
| S11 | Secure document vault | **Exists/Partial** | `documents`, `property_documents`, storage backend, provenance. Confirm 5-min signed view URL, watermark, access log, auto-delete of ID docs. |
| S12 | Ops review queue & verification | **Partial** | `verifications/queue` + admin. Go-live gate on all checks is now enforced (draft by default; `POST /listings/{id}/go-live` and both status write paths return 409 without verification evidence). Gap: `review_tasks` two-person rule for title exceptions. |
| S13 | Safety reports & trust desk | **Missing** | `reports` table = AI reports, not `safety_reports`; no freeze/warn/dismiss + strikes. |
| S14 | Notifications & email | **Blocked/Partial** | messaging provider keys present but empty; no `notifications`/`outbox`. Email needs a provider (Resend/SMTP) contract. |
| S15 | Payments: Pro plans & Founding seats | **Exists/Partial** | `payments/subscribe`, `payments/webhooks/{gateway}`, `wallet`, `agent_subscriptions`. Confirm webhook-signature/idempotency, GST invoices, founding flag. |
| S16 | AI natural-language search | **Partial** | `ai/chat` + search exist. Done 2026-11-01 (honesty, not capability): the endpoint calls no model, so it now says so - `ai_conversation_messages.ai_generated` (migration `015_ai_chat_provenance`, NULL = predates tracking), `AIAgentResponse.ai_generated/generated_by/model_used/listings_filtered_by_query`, `GET /ai/conversations/{id}/messages` so the console's label survives a reload, the four canned paragraphs retracted their "your query matched N listings" and legal-pass wording, and an empty catalogue reads as empty. 7 tests (`test_ai_chat_provenance.py`) + 5 browser journeys (`e2e/ai-agent.spec.ts`); `design_audit.py` fails if the old claims return. Gaps: still a keyword matcher - strict-JSON parse + schema validation + eval set + spend cap, and real natural-language search is **Blocked** on an LLM key (mock can't). |
| S17 | AI "Ask about this home" | **Partial** | RAG chat exists. Gap: listing-grounded context built server-side; injection eval; **Blocked** on real LLM key. |
| S18 | Personal deal agent (saved searches) | **Missing** | `memory` exists; no `saved_searches` + daily match job + digest. |
| S19 | Legal, trust, help & consent | **Partial** | public pages exist; no `consents`/`callbacks`/`legal_versions` tables or cookie-gated analytics. |
| S20 | Analytics & admin metrics | **Exists/Partial** | `admin/usage`, jobs, `market_intel`. Gap: consented event tracking (`events`) + funnel metrics view. |
| S21 | Privacy: export & delete account | **Exists/Partial** | Done 2026-10-31: `/privacy/exports` (build, list, download, withdraw) + `/privacy/deletion` (status, request, cancel, execute) + admin `GET /privacy/deletion-requests`; `ExportJob` file + `DeletionRequest` grace window (migration `014_privacy_lifecycle`), 13 tests in `test_privacy_export_delete.py`. The snapshot is assembled server-side from every table holding the account's rows and expires (default 7 days, lazy file removal, 410 after); erasure re-checks the password, waits out a 30-day grace, and tombstones the identity while deleting/transferring only what is solely theirs — counterparties' deal records and the audit chain survive by design. Console Privacy tab is wired to the real routes, refuses to pretend in demo mode, and is covered by 8 browser journeys (`e2e/privacy.spec.ts`) that stub `/api/v1` and check the tab renders only what the API returned — including that erasure is not offered before the grace period ends. Gaps: built synchronously in-request (no worker/queue, nothing emailed), no legal-hold, and the statutory response clock is still a human process (S19 legal/consent surfaces unbuilt). |
| S22 | Languages, currencies & Arabic (RTL) | **Partial** | fx + currency formatting in frontend. Gaps: translation files, RTL, locale persistence. |
| S23 | SEO: city pages, sitemap & schema | **Partial** | Done 2026-10-31: `robots.txt` + `sitemap.xml` generated at build from the pages that ship (Vite plugin, so neither can rot), description/canonical/OG/Twitter and static Organization+WebSite JSON-LD on every public page, `noindex` on the console, a real `404.html`, and the `_redirects` soft-404 catch-all replaced with a 404. Gated by `scripts/seo_audit.py` and 4 Playwright crawl assertions. Gaps: **city and listing pages are still script-rendered from a hash route (`#/buy/dubai`)**, so they are not separately indexable, and there is no `og:image` (no share image asset exists). Both need SSG/prerender with real inventory - not fixed by writing meta tags. |
| S24 | Phone OTP & WhatsApp alerts | **Blocked** | Twilio/Gupshup keys empty; no OTP sign-in; WhatsApp must refuse (not fake success) when unconfigured. |
| S25 | Consent-only listing import | **Partial** | `ingestion` service + Firecrawl concept. Gaps: `imports` consent record, portal blocklist + SSRF guard, drafts→review. |
| S26 | Escrow status (licensed partner) | **Exists/Partial (Blocked on partner)** | `escrow_holds` + `payments/escrow/*` (create-order/verify/release/refund/status). Display-only until a real partner contract; Teyrano never holds funds. |
| S27 | KYC / identity verification (partner) | **Blocked/Missing** | no `kyc_checks`; DigiLocker/Aadhaar/UAE Pass/passport claimed-not-built. Needs a KYC provider contract. |

## Gate (market readiness)

Honesty/claims work is done. What still blocks a real launch is **external
contracts** (S14/S24 messaging, S16/S17 real LLM, S26 escrow partner, S27 KYC,
S23 SSR/prerender) and **business validation** (one-city pilot; uniqueness of the
verification ledger vs commodity CRMs). Recommended first vertical to finish:
one city + buyer-agent pair, selling the verification ledger.

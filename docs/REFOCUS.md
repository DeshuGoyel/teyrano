# Teyrano: Repo Refocus Pack (for DeshuGoyel/teyrano)

Written 4 Nov 2026 after reading the repo at commit `148e80d` (master):
README, AGENTS.md, docs/BACKLOG.md, docs/DESIGN.md, backend/app/main.py, api/router.py, models/models.py, the 21 frontend views, `.env.example`, and the last 40 commits.

> **Scope update (14 Nov 2026):** This dated pack contains India ↔ UAE-specific rationale and examples. Those are historical examples, not current product or launch scope. Teyrano is now global-first; use `AGENTS.md`, the newest entry in `docs/DECISIONS.md`, and the current product/launch roadmaps for scope. Keep all market and service availability claims evidence-gated; do not infer live global coverage or change factual code-status findings.

> **Tests were NOT run by me.** The repo is private, and this sandbox has no git credentials, so `git clone` failed. Every number below comes from the repo's own commit messages and docs (e.g. "backend 328 passed"). **Prompt T0** makes Qoder run every gate and paste the real output. Do that first.

---

## 0. How to use this pack

1. Open the repo in Qoder.
2. Run the prompts **in this order**: T0 → R1 → (Qwen RV-R1) → R2 → B1 → B2 → B3 → B4 → P1.
3. After each Qoder prompt, paste its diff + summary into Qwen with the matching review prompt. Then paste Qwen's findings back into Qoder with **L1**.
4. Merge to `master` only when every acceptance criterion (AC) is ✓ and Qwen says PASS.
5. One prompt = one branch. Never combine two prompts.

---

## 1. What I found (summary)

**Strong:** test gates (pytest, vitest, Playwright, design_audit, seo_audit), the honesty doctrine, the public DTO whitelist, the hash-chained audit log, privacy export/delete, consent-only import, prerendered city pages, Alembic discipline, no secrets in `.env.example`.

**Problems:**

| # | Problem | Evidence in repo |
|---|---|---|
| 1 | Product identity drift: half the app is a generic "AI knowledge workspace" | Routers `youtube`, `documents`/`chat` (RAG), `memory`, `tasks`, `reports`, `webhooks` (n8n). Views `YouTubeResearchView`, `KnowledgeLibraryView`, `MemoryView`, `TasksView`, `ReportsView`, `AutomationsView`, `GlobalInvestmentView`, `MonetizationEngineView`, `ChatView`. Seed users `owner@nexus.ai`. Header `X-Nexus-Secret`. `PROJECT_NAME="Teyrano — Autonomous AI Real Estate OS & Global CRM"`. `main.py` description lists YouTube ingestion first |
| 2 | Core buyer features missing | `users` has no citizenship, residence, cities, budget or locale. BACKLOG: S07 saves **Missing**, S13 **Missing**, S18 **Missing**, S06 versioned tax rules **Missing**, S08 buyer visits **Partial**, S01 no OTP/Google/onboarding |
| 3 | Frontend is a workspace console (Owner/Editor/Viewer), not a buyer marketplace | `RoleEnum` = owner/editor/viewer. Public `frontend/index.html` is a 330 KB hand-written SPA with a hardcoded `HOMES` array |
| 4 | Design doc is outdated | `docs/DESIGN.md` = old "paper" theme with Instrument Serif and #0F5C48. The approved design is **v3** (Airbnb × Zillow + LensBar, ALL-IN price, ProofBar, cross-city compare) |
| 5 | Time spent on non-MVP polish | About 20 of the last 40 commits fix YouTube, n8n, CRM KPIs and RAG provenance |
| 6 | Zero inventory | 0 ACTIVE listings in any database, so the map and city pages are empty (a business task, not a code task) |
| 7 | Size | ~50 tables, 145 API paths: heavy for a solo founder |

---

## 2. Run the tests yourself (Windows, about 15 minutes)

If you'd rather see the results before giving Qoder anything, run this in PowerShell from the repo root and paste the output to me:

```powershell
cd backend
.\venv\Scripts\activate
python -m pytest -q 2>&1 | Select-Object -Last 15
python -m alembic heads
cd ..\frontend
& npm.cmd run lint 2>&1 | Select-Object -Last 5
& npm.cmd run test 2>&1 | Select-Object -Last 8
& npm.cmd run build 2>&1 | Select-Object -Last 5
& npm.cmd run e2e 2>&1 | Select-Object -Last 8
python scripts\design_audit.py 2>&1 | Select-Object -Last 5
python scripts\seo_audit.py 2>&1 | Select-Object -Last 5
```

Also check GitHub → repo → **Actions** tab: is the latest `ci.yml` run green or red?

---

## 3. Prompts

### T0 · Qoder · Baseline: run every gate, change nothing

```
You are the implementation owner for Teyrano. TODAY YOU CHANGE NO CODE.
Read AGENTS.md first.

Run every verification command listed in AGENTS.md "Verification before done", from a clean checkout of master:
backend: python -m pytest -q ; python -m alembic heads ; python -m alembic upgrade head on a fresh SQLite file ; python dump_openapi.py then `git diff --stat openapi.json`
frontend: npm run lint ; npm run test ; npm run build ; npm run e2e ; python scripts/design_audit.py ; python scripts/seo_audit.py

Output ONE table: Gate | Command | Result (exact pass/fail counts) | Duration | Notes.
Then list: (1) any failing or flaky test with its error, (2) any warning count that changed vs the numbers in CHANGELOG.md, (3) whether openapi.json is in sync, (4) the number of Alembic heads.
Do not fix anything. Do not commit. If a command cannot run on this machine, say exactly why.
```

---

### R1 · Qoder · Refocus: put non-core modules behind a "Labs" flag + rename

```
You are the implementation owner for Teyrano. Task R1: REFOCUS the product surface. Build nothing new for buyers in this task.

READ FIRST: AGENTS.md, docs/ARCHITECTURE.md, docs/AUTHZ.md, docs/BACKLOG.md, backend/app/api/router.py, backend/app/core/config.py, frontend/src/components/layout/AppShell.tsx, .github/workflows/ci.yml.

WHY: Teyrano is a cross-border home-buying platform (India <-> UAE). The repo grew a generic AI knowledge-workspace (YouTube research, RAG knowledge library, memory, tasks, reports, n8n automations, global investment, monetization simulator). These are not in the MVP and dilute the product. We HIDE them; we do NOT delete them (their tests and honesty guards stay valuable).

STEP 0 — PLAN ONLY. List every file you will touch, every route and view affected, the exact flag design, how tests run with the flag on/off, how openapi.json is generated, and risks. Wait for "go".

SCOPE
1. Backend flag
   - Add setting LABS_MODULES (comma or JSON list, default EMPTY in .env.example, .env.production.example and production). Valid values: youtube, knowledge (documents + chat RAG), memory, tasks, reports, automations (webhooks/n8n).
   - In app/api/router.py include those routers ONLY when their module is enabled. Core routers (auth, workspaces, admin, privacy, properties, listings, crm, deals, agent_profiles, ai_agent, search_engine, payments, verifications, wallet, fx_rates, imports, markets) are always on.
   - If ai_agent/ or any core service imports a labs module at import time, keep the import working; only route registration is gated.
   - GET / root response adds "labs_modules": [...] (enabled ones) so an operator can see the state.
2. Frontend flag
   - VITE_LABS_MODULES mirrors the backend list. AppShell hides nav entries + routes for: YouTubeResearchView, KnowledgeLibraryView, ChatView (RAG), MemoryView, TasksView, ReportsView, AutomationsView, GlobalInvestmentView, MonetizationEngineView when their module is off. A direct hash link to a hidden view shows the existing not-found/empty pattern ("This module is not enabled"), never a broken page.
   - Default nav with labs off = Discover (PropertyDiscoveryView), Assistant (AIAgentChatView), Deal room, CRM, Family decision room, Safety & privacy desk, Profile, Admin (admins only).
3. Naming clean-up (honesty: public copy is a claim)
   - PROJECT_NAME -> "Teyrano". Remove "Autonomous AI Real Estate OS" and "Global CRM" from config, main.py description, README title, openapi.json, frontend titles. main.py description must describe: verified listings, sourced checks, all-in cost estimates, deal room with escrow-status ledger (no funds held), CRM for licensed agents. Mention labs modules only as "optional, disabled by default".
   - Seed accounts: replace @nexus.ai with a domain that the register endpoint's email validator accepts (pick one, document why, e.g. a teyrano.com subdomain address). Update README credentials table.
   - Webhook header: accept X-Teyrano-Secret; keep X-Nexus-Secret working for 1 release, logged as deprecated. Rename N8N_WEBHOOK_SECRET doc comments accordingly (env var name may stay to avoid breaking deploys - say so).
   - Add "nexus" (case-insensitive, outside migration files, CHANGELOG history and the deprecated-header shim) and "Autonomous AI" to the existing retired-product-name scan in CI.
4. Docs
   - README: top section rewritten for the buyer product; the blueprint table keeps its honesty; add "Labs modules (off by default)" section listing each module and how to enable it.
   - docs/BACKLOG.md: add row "R1 Refocus" with status; docs/DECISIONS.md: record the decision (date, why hidden not deleted).
   - CHANGELOG.md entry.

TESTS
- Run the full backend suite TWICE: once with LABS_MODULES = all modules (existing tests must stay green - mark labs tests so they skip cleanly when their module is off), once with LABS_MODULES empty (core tests green; labs tests skipped, not failed).
- New test: with labs off, GET /api/v1/youtube/... , /chat/..., /memory/..., /tasks/..., /reports/..., /webhooks/n8n/... return the structured 404; with a module on, its route answers as before.
- New test: route auth policy test still passes in both modes.
- openapi.json committed = generated with labs OFF (the production default). CI drift check must use the same setting - update ci.yml if needed.
- Frontend: vitest for the nav filter (labs off hides exactly the 9 views; on shows them); Playwright: at 360px with labs off, every visible nav item opens a real view, and a hidden view's hash shows "This module is not enabled".
- design_audit.py and seo_audit.py: 0 findings / 0 failures.

ACCEPTANCE CRITERIA
AC1 With default env (labs off) the API docs (/docs) list zero youtube/chat/memory/tasks/reports/n8n routes, and those URLs return the structured 404.
AC2 With LABS_MODULES=youtube,knowledge,memory,tasks,reports,automations the full previous suite passes with the same count as T0 (state the number).
AC3 The console nav with labs off shows only buyer/agent/deal/safety/profile/admin views; no hidden view is reachable by clicking.
AC4 grep for "nexus" and "Autonomous AI" in shipped code, README, openapi.json and frontend dist returns nothing except the documented deprecated-header shim and migration history; CI enforces it.
AC5 No migration edited; still exactly one Alembic head; openapi.json in sync.
AC6 Nothing deleted: every labs router, view, model and test still exists and runs when enabled.

COMMIT on branch chore/r1-refocus with Conventional Commits. Write docs/slices/R1.md (what changed, flag table, how to enable a module, test evidence). Paste the full gate table (same format as T0) at the end. Do not merge.
```

---

### RV-R1 · Qwen · Review the refocus

```
You are a senior staff engineer reviewing ONE change in Teyrano (FastAPI + SQLAlchemy async + Alembic backend, React/Vite console + hand-written public index.html). Teyrano is a cross-border home-buying platform (India <-> UAE). Change R1 hides non-core "labs" modules (YouTube, RAG knowledge, memory, tasks, reports, n8n automations, investment & monetization views) behind LABS_MODULES / VITE_LABS_MODULES, and renames "Nexus"/"Autonomous AI" branding.

I'm pasting: docs/slices/R1.md, the diff, and the gate table.
Review:
1. Can any labs route still be reached with the flag off (router included elsewhere, mounted by another router, reachable via ai_agent tools, background jobs or webhooks)?
2. Does any core feature silently depend on a labs module (imports, DB relationships with cascade, seed data, frontend API client calls that now 404)?
3. Tests: do labs tests SKIP (not pass vacuously, not fail) when off? Is the suite count with all modules on equal to the baseline?
4. openapi.json + CI drift check consistent with the production default?
5. Deprecated X-Nexus-Secret shim: time-boxed, logged, constant-time compare kept?
6. Copy: any remaining claim that the product is an "AI OS", or a sentence describing a hidden module as available?
Output: findings table (Severity Blocker/High/Medium/Low | File:line | Problem | Exact fix), AC1–AC6 Met/Not met, verdict PASS or CHANGES REQUIRED.
```

---

### R2 · Qoder · Replace DESIGN.md with the approved v3 design + tokens

```
Task R2: adopt the approved v3 design system. No new features.

INPUTS: design/reference/home_v3.html (I am adding this file to the repo - the approved homepage; treat it as the look-and-feel source of truth, NOT as production code), and the "docs/DESIGN.md" + "Signature components" sections I paste below from the Teyrano UI pack.

STEP 0 — plan: which tokens change in tailwind.config.js, which design_audit.py rules reference old tokens/fonts (Instrument Serif, #0F5C48, mute #5F646D etc.), how contrast rules stay satisfied, which views will visibly change. Wait for "go".

DO
1. Replace docs/DESIGN.md with the v3 design system (tokens, Plus Jakarta Sans only, radius 18/28, shadows, components list, Signature components: LensBar, ProofBar, AllInPrice, EligibilityChip, ineligible greyed state, CompareTray/CompareTable, VerifiedRing, CheckRow, CostBreakdown, PriceBox, MapView pins). KEEP the existing "Honesty-in-UI" section verbatim - it is load-bearing.
2. Update tailwind.config.js tokens to v3 (brand #0e7a55, brand-hover #0a6346, brand-soft #e5f3ec, amber #b86e10/#fdf2e2, red #c03a2b/#fbe9e6, ink #1d1f1e, ink-2 #4a4f4c, muted #7a7f7b, line #e8e6e1, surface-2 #f7f6f3). If muted #7a7f7b fails design_audit's AA contrast rule for body text on white, keep the audit rule and use a darker muted for body text (state the value); never weaken the rule.
3. Remove Instrument Serif from the console and docs; headings use Plus Jakarta Sans 800 with tight letter-spacing.
4. Update design_audit.py token/font expectations to the new values (each changed rule: old -> new, why). Mutation-check every changed rule (break it, see the audit fail, restore) as .qoder/rules/design-audit.md rule 9 requires.
5. Do NOT restyle frontend/index.html in this task (P1 does that). Console views only get the token swap.

ACCEPTANCE CRITERIA
AC1 docs/DESIGN.md matches v3; the Honesty-in-UI section is unchanged.
AC2 No reference to Instrument Serif or #0F5C48 remains in src/, tailwind config or docs (except CHANGELOG history).
AC3 design_audit.py 0 findings, each changed rule mutation-verified (paste evidence).
AC4 Playwright screenshots of 3 console views at 1280 and 360 attached to docs/slices/R2.md; no contrast regressions.
AC5 lint/test/build/e2e green.
Branch chore/r2-design-v3.
```

---

### B1 · Qoder · Buyer profile & onboarding (S01 core: the passport)

```
Task B1 (completes slice S01 for buyers). This unlocks Teyrano's core differentiator: everything is shown for the buyer's PASSPORT.

READ: AGENTS.md, docs/AUTHZ.md, backend/app/models/models.py (User), app/api/v1/auth.py (/auth/me, PATCH /auth/me), app/services/privacy.py (export + erasure), frontend ProfileView.tsx, context/AppContext.

STEP 0 — plan + wait for "go". Decide and justify: separate table buyer_profiles (preferred - keeps users lean and erasure simple) vs new columns on users.

DATABASE (new Alembic revision 018_buyer_profile, never edit old ones)
buyer_profiles: user_id (PK, FK users.id ON DELETE CASCADE), intent enum(buy, rent, sell, agent), citizenship_country (ISO-3166 alpha-2, nullable until set), residence_country (alpha-2), is_oci bool default false (Indian Overseas Citizen - affects Indian eligibility), cities JSON list (slugs from a fixed allowlist: mumbai, bengaluru, dubai, london), budget_min numeric(18,2) null, budget_max numeric(18,2) null, budget_currency (ISO-4217) null, display_currency (ISO-4217) default derived from residence, locale default 'en', whatsapp_opt_in bool default false, marketing_opt_in bool default false, onboarded_at timestamptz null, updated_at.
Constraints: budget_min <= budget_max when both set; currency required when any budget is set; country codes validated against a list in code.

API
- GET /api/v1/me/profile -> the caller's profile (creates an empty row lazily, never 404 for a signed-in user).
- PUT /api/v1/me/profile -> Pydantic validation, identity from token only, partial updates allowed, sets onboarded_at when intent + citizenship + residence are all present for the first time.
- Opt-in changes are audited (consent.changed) with old/new values; nothing else PII-heavy goes into the audit row.

PRIVACY
- privacy export includes buyer_profiles; erasure deletes the row. Extend the existing privacy tests.

FRONTEND (console)
- 3-step onboarding sheet after first sign-in when onboarded_at is null: 1) What brings you here (buy / rent / sell / I'm an agent) 2) Citizenship + country you live in + "I hold an OCI card" (only when citizenship != IN) 3) Cities + budget + currency. "Skip for now" (re-prompt at most once per session).
- ProfileView gets an editable "Buying preferences" card.
- Global LensBar component (from DESIGN.md) reads the profile: "Viewing as 🇮🇳 Indian (NRI) · prices all-in in ₹ · Change". Signed-out users choose a passport locally (localStorage) and are invited to save it after sign-in.

TESTS
- Unit: validators (country, currency, budget ordering).
- API: own profile CRUD; another user cannot read/write it (IDOR via any id param - there must be none); anonymous 401; onboarded_at set exactly once; export contains it; erasure removes it.
- Playwright: first sign-in -> onboarding -> LensBar shows the chosen passport -> reload persists; skip path.

ACCEPTANCE CRITERIA
AC1 A signed-in user can set intent, citizenship, residence, OCI, cities, budget and currencies; values persist across reload.
AC2 There is no endpoint or parameter that reads or writes another user's profile (test proves it).
AC3 onboarded_at is set once, when the three required fields first exist.
AC4 Export includes the profile; erasure deletes it (tests).
AC5 LensBar shows the passport everywhere it is rendered and updates without reload after editing.
AC6 Exactly one Alembic head (018); openapi.json regenerated; all gates green.
Branch slice/s01-buyer-profile. docs/slices/S01.md updated.
```

---

### B2 · Qoder · Versioned tax rules + eligibility (S06 core)

```
Task B2 (slice S06). Turn the existing country_packs estimates into a versioned, reviewable rules registry, and make "Can I buy?" a real lookup.

READ: app/services/country_packs.py, /ai/all-in-cost in ai_agent.py, fx_rates router, docs/AUTHZ.md, AGENTS.md hard rule 3.

STEP 0 — plan + wait for "go". Show how existing country_packs numbers migrate into seed rows (marked status=approved? NO - mark them status=draft + source "country_packs 2026 estimate, needs professional review" unless a reviewer exists; explain how the public calculator behaves when only drafts exist: it must say "estimate, not yet professionally reviewed").

DATABASE (revision 019_rules_registry)
tax_rules: id, country (alpha-2), city_slug null, rule_key (e.g. dld_transfer_fee, stamp_duty, registration_fee, metro_cess, trustee_fee, agency_fee_typical), buyer_nationality null (null = any), buyer_residency enum(any, resident, non_resident) , value_pct numeric null, value_fixed numeric null, currency null, min_amount null, max_amount null, applies_when JSON null, notes, source_url, version int, status enum(draft, approved, retired), reviewed_by (user id) null, reviewed_at null, effective_from date, effective_to date null, created_by, created_at.
eligibility_rules: id, country, city_slug null, property_kind enum(residential, agricultural, plantation, commercial, any), nationality null, holder_type enum(any, citizen, oci, foreign_national), can_buy bool, conditions text, source_url, version, status, reviewed_by, reviewed_at, effective_from, effective_to.
Approved rows are immutable: an ORM guard (like the audit guard) refuses UPDATE of approved rows; an edit creates version+1 as draft.

API
- GET /api/v1/rules/cost?listing_id=&nationality=&residency=&mortgage_amount= -> line items, total in listing currency, converted total in the caller's display currency with fx rate + as_of date, rules version list, reviewed_by/at or "not yet professionally reviewed".
- GET /api/v1/rules/eligibility?country=&city=&property_kind=&nationality=&holder_type= -> can_buy (true/false/null), conditions, source_url, version. null + reason "We don't have verified rules yet" when nothing matches - NEVER guess.
- Admin: GET/POST /api/v1/admin/rules (POST always creates a new version as draft), POST /api/v1/admin/rules/{id}/approve (platform admin only, audited), POST /retire.
- /ai/all-in-cost must call the same pure cost function (one implementation, unit-tested) - no second formula anywhere.

TESTS
- Golden cases (Dubai, Mumbai, Bengaluru) computed by the pure function, labelled sample.
- Draft vs approved selection; effective date windows; approved row UPDATE refused; new version on edit.
- Eligibility: Indian citizen -> Mumbai residential true; British non-OCI -> Mumbai residential false; British OCI -> true; agricultural -> false for NRI; Dubai freehold -> true for all; unknown country -> null with "no verified rules".
- The card/listing/compare surfaces later must use these endpoints: add a contract test that /ai/all-in-cost and /rules/cost return the same total for the same input.

ACCEPTANCE CRITERIA
AC1 One pure cost function; all cost endpoints use it (test).
AC2 Approved rules cannot be edited; edits create a new draft version (test).
AC3 Every response carries rules version + review state; unreviewed drafts are labelled as such in the payload.
AC4 No matching rule -> explicit "no verified rules yet", never a number or a guess.
AC5 Eligibility handles citizen / OCI / foreign national for India and freehold for Dubai (tests above).
AC6 Admin endpoints are admin-only and audited; one Alembic head; openapi regenerated; all gates green.
Branch slice/s06-rules.
```

---

### B3 · Qoder · Saved homes (S07)

```
Task B3 (slice S07): saves.
DATABASE revision 020_saves: saves(user_id FK users CASCADE, listing_id FK listings CASCADE, price_at_save numeric, currency_at_save, created_at, PK(user_id, listing_id)).
API: PUT /api/v1/me/saves/{listing_id} (idempotent; only ACTIVE listings; 404 otherwise - same rule as the public read path), DELETE same path (idempotent), GET /api/v1/me/saves (with current price, status, price change since save, current checks count).
UI: heart on discovery cards + listing passport; optimistic toggle with rollback + toast; "Saved" tab in the buyer area with badges "Price dropped" / "No longer available". Signed-out heart opens sign-in, then completes the save exactly once.
Privacy: export includes saves; erasure deletes them.
TESTS: double PUT = one row; save a DRAFT -> 404; user B cannot list A's saves; listing goes PAUSED -> appears as "No longer available"; e2e signed-out -> sign in -> saved once.
AC1 idempotent; AC2 non-active cannot be saved; AC3 private per user (tests); AC4 price-change + availability badges correct; AC5 export/erasure covered; AC6 gates green, one head.
Branch slice/s07-saves.
```

---

### B4 · Qoder · Buyer visit booking (S08)

```
Task B4 (slice S08): buyer-facing visits with two time zones.
STEP 0 decide and justify: reuse crm site_visits (agent-led) with a buyer-facing state machine, or a new visits table linked to it. Do not create two sources of truth for the same visit.
States: requested -> confirmed | rescheduled | declined ; requested/confirmed -> cancelled (by buyer) ; confirmed -> done. Invalid transitions return 409.
Fields: listing_id, buyer_id, agent_id (from listing), slot_start timestamptz (UTC), listing_timezone (IANA, e.g. Asia/Dubai), mode in_person|video, note.
Rules: one active booking per listing+slot (unique partial index or equivalent on SQLite); a buyer max 3 active visits per listing; only ACTIVE listings.
API: POST /api/v1/visits, GET /api/v1/me/visits, GET /api/v1/agent/visits, POST /api/v1/visits/{id}/actions {confirm|reschedule(new slot)|decline|cancel|done}.
Authorization: visible to the buyer, the listing's agent/agency members, admin. Everyone else 404.
UI: booking sheet showing each slot in BOTH the listing's local time and the buyer's time ("Tue 6 Nov, 6:00 pm Dubai · 7:30 pm your time"); buyer Visits tab; agent inbox in the agent/CRM area.
Audit each transition. Notifications: write to a simple notifications table only if one exists; otherwise leave a TODO naming S14 (do not fake a "sent" toast).
TESTS: transitions incl. 409s; double-booking refused; third party 404; timezone rendering test (London buyer, Dubai listing, DST date); e2e request -> agent confirm -> buyer sees confirmed.
AC1–AC6 = the above + gates green + one head. Branch slice/s08-visits.
```

---

### P1 · Qoder · Public buyer frontend in the v3 design, wired to real APIs

```
Task P1: replace the public hand-written frontend/index.html catalogue (hardcoded HOMES) with the v3 design, reading REAL data.

INPUTS: design/reference/home_v3.html (approved look), docs/DESIGN.md (v3, from R2), endpoints from B1/B2/B3/B4 + existing /search/properties, /properties/{id} passport, /markets/map.

STEP 0 — plan + wait for "go". Decide: keep appType 'mpa' + prerendered /buy/* pages (must keep - SEO). Build the public pages as React entry points (e.g. index.html -> src/public/Home.tsx, search.html, home.html?id=) OR keep a hand-written SPA; justify. Show how design_audit's "preview notice / Example chip while fixtures exist" rule is satisfied: with real data the notice disappears automatically ("label by data, not by build", as in commit 34a6dac).

BUILD (from DESIGN.md components)
Header + LensBar (passport + currency + "Only homes I can buy" switch) · HeroSearch (Where / Budget / Bedrooms / Your passport) · CategoryRow · ListingCard with ProofBar (segments = REAL verified badge count from the verification ledger, never a default), ALL-IN price from /rules/cost, EligibilityChip from /rules/eligibility, ineligible greyed state, "+ Compare" · Map split with all-in price pins (approximate area only) · Compare tray + table (cross-city, user currency, FX date) · listing modal/page with 7 CheckRows, PriceBox, "Book a video visit" (B4), Save (B3).
Empty inventory: an honest empty state ("No verified homes yet in Dubai — Founding agents are onboarding") + the sample preview clearly labelled; never fill with fixtures silently.

TESTS
- Playwright (desktop + 360px): passport India -> British flips Mumbai chips to "Not allowed (OCI can)" and greys cards; switch hides them; compare 1 Dubai + 1 Mumbai shows totals in ₹; all-in on card == listing page == compare table; empty inventory state.
- axe 0 serious; seo_audit 0 failures; Lighthouse mobile LCP < 2.5s on the home page.
ACCEPTANCE CRITERIA
AC1 No hardcoded listing array ships when the API returns data; fixtures only behind a visible "Sample" label.
AC2 ProofBar count = verified badges in the ledger (test with 0, 5, 7).
AC3 All-in price is the same number on card, page and compare (test).
AC4 Eligibility + greying + switch work for IN / GB / GB+OCI / AE.
AC5 Matches design/reference/home_v3.html at 1280 and 360 (screenshots in docs/slices/P1.md).
AC6 All gates green; prerendered /buy/* pages still generated and in the sitemap.
Branch feat/p1-public-v3.
```

---

### L1 · Qoder · Apply review findings

```
Qwen reviewed branch <branch>. Findings below. For each: agree/disagree in one line. Fix every Blocker and High, plus the Mediums/Lows you agree with. Nothing outside the findings. Add a test that fails before each fix and passes after. Re-run every gate and paste the table. Update docs/slices/<ID>.md "Review log". Commit "fix(<id>): address review findings".
FINDINGS:
[paste]
```

### RV · Qwen · Generic slice review for this repo (B1–B4, P1)

```
You review ONE Teyrano slice. Stack: FastAPI + SQLAlchemy 2 async + Alembic + Pydantic v2, custom JWT (get_current_user), SQLite in tests / Postgres in prod, React 18 + Vite + TS + Tailwind console, public MPA pages with prerendered /buy/*. Rules: platform not broker, never holds funds, no invented tax/legal numbers (versioned rules, "estimate", "no verified rules yet"), no portal scraping, addresses/phones/documents never public, honesty doctrine (no default shown as a measurement, no capability claimed that does not exist), one Alembic head, identity only from the token, default-deny authorization re-checked per object.
I paste: acceptance criteria, docs/slices/<ID>.md, the diff, the gate table.
Check: (1) authorization & IDOR on every new endpoint, (2) migration safety on SQLite AND Postgres, constraints, indexes, ON DELETE, (3) privacy export/erasure coverage for any new personal table, (4) honesty: any default rendered as data, any copy claiming an unbuilt capability, (5) edge cases (timezones/DST, currencies with missing FX, double submit, listing paused mid-flow), (6) tests prove each AC (name the test), (7) copy & v3 design consistency.
Output: findings table (Severity | File:line | Problem | Exact fix), AC check, missing tests as Given/When/Then, verdict PASS or CHANGES REQUIRED.
```

### W1 · Qoder · Weekly status ("what's left?")

```
No code changes. For R1, R2, B1–B4, P1 and every S00–S27 row in docs/BACKLOG.md: status, branch, merged?, AC ✓/total, tests passing. Run all gates (T0 table). List skipped tests, TODO/FIXME, endpoints without an authz test, tables holding personal data not covered by export/erasure. Recommend the next 3 tasks with reasons.
```

---

## 4. What stays outside the code (you)

- Get 5–10 real listings from Founding agents and push them through `POST /imports/`. The map and city pages stay empty until you do.
- Lawyer review of the tax/eligibility rules, so they can move from draft to approved.
- Validation gate: 10 conversations + 3 paid Founding seats.
- Check the commit email (`kaminigoyl2@gmail.com`). If it isn't yours, fix `git config user.email`.

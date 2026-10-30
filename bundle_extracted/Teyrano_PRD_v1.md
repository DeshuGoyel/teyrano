# Teyrano — Product Requirements Document (PRD) v1.0
**Owner:** Deshu (Founder) · **Date:** 29 Oct 2026 · **Status:** Draft for validation
**Prototype:** Teyrano main app (live) · **Build spec:** Teyrano_Master_Build_Prompt_v2.md

---

## 1. Summary
Teyrano is the safest way to buy, rent or stay in a home in another country. Every listing shows what has been verified (7 standard checks, each with registry source and date), what the buyer will really pay given their nationality, and who they are dealing with. Buyer deposits sit with a licensed escrow partner and release only when every check passes. Agents get a free CRM and cross-border co-broking; owners get a portable Property Passport.

**Launch corridor:** India ⇄ UAE (Mumbai, Bengaluru, Dubai), then London.

---

## 2. Problem
| Who | Pain today | Evidence / signal |
|---|---|---|
| NRI / cross-border buyer | Can't verify ownership, loans or approvals from abroad; surprised by taxes; scared of fraud; must fly in to close | Portals stop at the lead form; verification exists only country-by-country (Landeed IN, Moverly UK) |
| Agent | Leads are low-quality, unanswered leads lose deals, cross-border clients slip away because no trusted partner network | 30% of leads went unanswered before Property Finder built SuperAgent |
| Owner / seller | Fake/duplicate listings undercut them; buyers don't trust self-declared info | Rising "verified" badges on Bayut/Property Finder, but opaque and platform-locked |
| Landlord abroad | Collecting rent, renewals and repairs remotely is painful | — |

---

## 3. Goals & non-goals
**Goals (first 12 months)**
1. Become the default place where India ⇄ UAE cross-border buyers check a home before paying.
2. 1,000+ live listings with ≥ 5/7 checks in Mumbai, Bengaluru, Dubai.
3. 150 paying agents; median agent reply < 30 min.
4. 50 deals closed through Teyrano journeys with zero deposit fraud.

**Non-goals (v1)**
- Nightly holiday rentals (see §11), tokenised ownership, metaverse, becoming a brokerage, holding customer funds, 9-country launch, "AI-first" marketing.

---

## 4. Personas
1. **Rahul, 34 — NRI in Dubai buying in Pune/Mumbai.** Software lead, ₹1.5–2.5 Cr budget, worried about title & builder fraud, can visit once a year. *Job:* "Buy a flat back home without being cheated."
2. **Aisha, 41 — Mumbai investor buying in Dubai.** Wants yield + Golden Visa, confused by DLD fees and freehold zones. *Job:* "Put money in a safe, high-yield Dubai unit."
3. **Priya, 32 — independent agent, Bandra.** 14 mandates, juggles WhatsApp + Excel. *Job:* "More serious buyers, less chasing, close cross-border deals."
4. **Layla, 38 — Dubai broker.** Has Indian buyers asking about Mumbai. *Job:* "Refer clients safely and get paid my split."
5. **Mr. & Mrs. Iyer, 60 — owners renting out a Powai flat while living in Singapore.** *Job:* "Rent, repairs and renewals without calls at 3 am."

---

## 5. Scope & priorities
| Priority | Epic |
|---|---|
| **P0 (MVP, weeks 5–10)** | E1 Search & discovery · E2 Listing page with 7 checks & cost to buy · E3 Can I buy here? · E4 Visits & offers · E5 My journey + escrow deposit lock · E6 Seller listing with authority · E7 Agent CRM (Today, Leads, Listings) · E13 Security & privacy baseline |
| **P1 (weeks 11–16)** | E8 Co-broking · E9 Property Passport · E10 Live markets & price outlook · E11 Personal deal agent (approval-gated) · Rentals + 1–6-month stays |
| **P2 (months 5–12)** | E12 3D twin + Point & Know AR (mobile app) · Photo search · Landlord tools (My home) · Labs packs (categories, total price, wishlists, building reviews, instant visits) · Try-before-you-buy short stays (Dubai, licensed partners only) |

---

## 6. Epics, user stories & acceptance criteria

### E1 — Search & discovery
- **US1.1** As a buyer I can type "2 bed near metro in Dubai under 2.5M" and see matching homes.
  *AC:* parser extracts beds ≥ 2, city, transit keyword, max price + currency; shows "Showing: …" summary; < 1.5 s P95.
- **US1.2** As a buyer I can filter by price band, beds, type, verified-only, and "Only what I can buy".
  *AC:* "Only what I can buy" uses the nationality in my profile; hidden count is shown ("4 hidden — not allowed for Indian citizens").
- **US1.3** As a buyer I can see results on a map with clusters and price pins.
- **US1.4** As a buyer I can save a search and receive alerts by WhatsApp/email.
  *AC:* alert within 15 min of a matching listing going live; one-tap unsubscribe.

### E2 — Listing page
- **US2.1** I see 7 checks with status (✓ ◐ ○), source and date. *AC:* never shows "clear title"; open items show "Request" which notifies the seller (48 h SLA).
- **US2.2** I see the total cost to buy for this country, with toggles "I live abroad" / "second home". *AC:* every line comes from a versioned rules record with date; totals reconcile to the rupee/dirham.
- **US2.3** I see a price check against comparable sales (range, sample size, window).
- **US2.4** I see a 12-month price outlook range clearly labelled as an estimate.
- **US2.5** I can book a visit, make an offer, message the agent (number hidden), or ask the assistant.

### E3 — Can I buy here?
- **US3.1** I choose my nationality and see verdict (✅/⚠️/⛔) + extra taxes, visa, remote buying, money & mortgage. *AC:* changing nationality updates cost lines; "general guidance, not legal advice" shown; rules reviewed by local counsel before launch.

### E4 — Visits & offers
- **US4.1** I pick in-person or video visit and an available slot. *AC:* busy slots disabled; confirmation on WhatsApp; creates a Lead in the agent's CRM.
- **US4.2** I make an offer with conditions (checks clean, lawyer approves title, mortgage in 21 days). *AC:* suggested price shows reasoning; agent notified; deal created on acceptance.

### E5 — My journey & escrow
- **US5.1** I see my stage (Find → Visit → Offer → Checks → Closing → Move in) and my to-dos.
- **US5.2** The "Pay deposit" step is locked until 7/7 checks are done or my lawyer waives open items. *AC:* deposit is paid directly to the escrow partner; Teyrano never receives funds; release only on registered deed evidence.
- **US5.3** I see my team (agent, lawyer, lender, seller) and can message them.

### E6 — Sell / list
- **US6.1** I get a free value estimate (range + sample size).
- **US6.2** I list in 3 steps; I must declare authority (owner / co-owner / agent mandate / POA). *AC:* co-owners get consent requests; POA goes to lawyer review; listing shows "Not yet checked" until documents are verified.
- **US6.3** For Dubai listings, the DLD advertising permit number is required before going live.

### E7 — Agent CRM (Teyrano Pro)
- **US7.1** Today: overdue replies first, document chases, expiring listings.
- **US7.2** Leads kanban with drag & drop, score, SLA timer, AI-drafted WhatsApp reply (editable).
- **US7.3** Listings: health/checks progress; import via CRM, feed file, CSV, or own website (consent-only).
- **US7.4** Plan & billing: Free / Pro ₹1,499 ($29) / Team ₹4,999 ($99).

### E8 — Co-broking
- **US8.1** I post a buyer requirement with a split; another licensed agent accepts; both e-sign; client contact unlocks only after signatures. *AC:* split recorded on the deal; payout tracked at completion.

### E9 — Property Passport
- **US9.1** As an owner I can share a verified record (facts, 7 checks, scan measurement) via link/QR with a SHA-256 fingerprint; documents are never included; valid 90 days; revocable.

### E10 — Live markets
- **US10.1** City/area page: median price/sq ft, 12-month change, yield, days to sell, index chart with p10–p90 outlook, fair-price meter, infra projects with status, supply pipeline, underpriced alerts.

### E11 — Personal deal agent
- **US11.1** I set a mandate (budget, min checks, areas, visit windows, negotiation range).
- **US11.2** The agent shortlists, proposes visits, drafts offers, chases documents; binding actions require my approval; I can pause. *AC:* it never pays, signs or shares ID; every action logged.

### E12 — 3D twin, AR, photo search (P2)
- **US12.1** Agents scan with the mobile app; buyers walk through Dollhouse / Floor plan / Walk; measured area updates the size check.
- **US12.2** Point & Know: camera view shows units for sale/rent, prices, checks (mobile app).
- **US12.3** Search by photo returns visually similar homes with % match.

### E13 — Security & privacy (P0)
- Passkeys + MFA (agents/admins), RLS, per-document encryption keys, view-only watermarked documents, "who viewed my documents" log, auto-delete IDs 30 days after deal, phone-number masking, data residency (IN/UAE/EU), PII-stripped AI calls, Privacy & Security centre, breach runbook (CERT-In 6 h, GDPR 72 h).

---

## 7. Key workflows (summary — diagrams in the Playbook)
1. **Buyer:** search → listing → Can I buy? → book visit → offer (conditions) → checks chase → lawyer review → deposit to escrow (unlocked at 7/7) → registration → release → move-in tasks.
2. **Seller:** value estimate → choose path (self-list / compare agents) → 3-step wizard + authority → live as "Not yet checked" → upload documents → reviewer verifies → checks turn ✓ → ranking improves.
3. **Agent:** lead arrives (search/visit/co-broke) → SLA timer → AI draft reply → visit → offer → deal checklist → completion → commission/split.
4. **Verification:** document uploaded → malware scan + OCR → registry cross-check (connector or manual) → reviewer decision (✓ / exception) with source + expiry → audit log → listing updated → re-check before expiry.
5. **Co-broking:** post requirement → accept → dual e-sign → contact unlock → deal → split payout.
6. **Scam report:** flagged message or report → listing frozen if high-risk → Safety desk review (24 h) → takedown/appeal → reporter informed.
7. **Data deletion:** request → identity step-up → export offered → deletion across DB, storage, backups (by retention schedule) → confirmation.

---

## 8. Success metrics
| Level | Metric | Target (month 6) |
|---|---|---|
| North Star | Cross-border buyers who reached "Offer" with ≥ 6/7 checks | 120 / month |
| Supply | Live listings with ≥ 5/7 checks | 1,000 |
| Agent | Paying agents · median first reply | 150 · < 30 min |
| Demand | Monthly active buyers · visit-request rate | 15,000 · 4% |
| Trust | Deposit fraud incidents · listings taken down for fraud | 0 · < 1% |
| Revenue | MRR | ₹15–20 L |
| Retention | Agent 3-month retention | > 80% |

---

## 9. Release plan
- **Alpha (week 8):** 10 agents, 100 listings, Mumbai + Dubai, invite-only buyers.
- **Beta (week 12):** 50 agents, 500 listings, public waitlist release, escrow partner live for 1 corridor.
- **Public v1 (month 5):** Bengaluru + London added, P1 features.
- **v2 (month 9–12):** mobile app with 3D scan + Point & Know, landlord tools, try-before-you-buy stays (Dubai).

---

## 10. Dependencies & risks
| Risk | Mitigation |
|---|---|
| Registry data access varies | Start where data is real (DLD, HM Land Registry, IGR states); human reviewer fallback |
| Escrow partner not secured | Sign 1 partner per corridor before beta; until then show "deposit protection coming" — no money flows |
| Two-sided cold start | Agent supply first (free CRM + import); NRI demand via communities & content |
| Legal claims risk | Counsel review of all public claims and eligibility rules; dated estimates |
| Fast followers (Square Yards, Bayut, Property Finder) | Lock partnerships early; own the cross-border verified-record standard |
| Data breach | Section E13 controls, pen test before beta, bug bounty |

---

## 11. Decision: Airbnb-style daily rentals
**Verdict: not in v1. Add "Try-before-you-buy stays" in Dubai only, via licensed operators, in v2.**
- Nightly rentals are a different business (cleaning, check-ins, 24/7 guest support, chargebacks) against Airbnb/Booking's scale — it would dilute the core promise.
- Law is restrictive in key markets: **Singapore** bans private-home stays under 3 consecutive months (URA); **New York** bars whole-home rentals under 30 days and requires host registration (Local Law 18); **London** caps short lets at 90 nights/year without planning permission; **Dubai** requires a per-unit Holiday Home permit from DET plus building approval.
- **What we take from Airbnb instead:** categories, total-price display, wishlists with family voting, photo tour by room, instant visit booking, verified two-sided reviews, "Top agent" (Superhost-like), flexible search, Teyrano Cover (insurer-backed).
- **v2 "Try-before-you-buy stays":** 7–29 nights for buyers already in a Teyrano journey, only DET-permitted units through licensed operators, permit number shown, 10% booking fee, stay cost credited if they buy through Teyrano within 6 months.
- **Keep 1–6-month furnished stays** (relocation) from P1 — legal in most target markets (Singapore ≥ 3 months only).

---

## 12. Open questions
1. Which escrow partner per corridor (bank escrow India; DLD-registered trustee UAE)?
2. Which registry connectors are feasible in month 1 (Maharashtra IGR, Karnataka Kaveri, DLD open data)?
3. Entity structure (India Pvt Ltd + UAE free-zone)?
4. Pricing validation for agents in Dubai vs Mumbai.
5. Reviewer model: in-house paralegals vs partner law firms per check.

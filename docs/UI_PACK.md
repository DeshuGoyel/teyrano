# Teyrano — Qoder UI Pack (design system + page map + prompts)

Put these files in your repo:

- `design/reference/home_v3.html` → the approved homepage design (download it from the thread)
- `docs/DESIGN.md` → section 2 of this file
- `docs/PAGES.md` → section 3 of this file

Then run the prompts in section 4, in order. **Every slice prompt (S00–S27) from the Prompt Pack stays the same.** Just add the single line from 4.3 at the end of each one.

---

## 1. Is it unique? (honest)

| Part | Unique? | Why |
|---|---|---|
| Visual style (big photos, pill search, card grid, map with pins) | **No, on purpose** | Buyers already know how Airbnb and Zillow work, so a familiar layout builds trust quickly. Nobody wins on layout alone. |
| **Passport field in search + "✓ You can buy / ✗ Not allowed" on every card** | **Yes** | Portals don't change what they show based on the buyer's passport. |
| **7 sourced checks with source, date and re-check date** | **Yes** | Portals show a generic "verified" tick, with no source and no date. |
| **True cost in your home currency, before you open the listing** | **Mostly** | Some portals have calculators, but none tied to the buyer's nationality. |
| **Deposit locked with licensed escrow until the checks pass** | **Yes** | This is the core promise. |
| Category "Golden Visa eligible" | Partly | Some Dubai portals have it, but not combined with the checks. |

**Rule for Qoder:** keep the layout familiar, but make the Teyrano parts (passport, checks, cost, escrow) the most visible thing on every page.

---

## 2. docs/DESIGN.md

```md
# Teyrano Design System (v3 — "Airbnb × Zillow, with proof")

## Feel
Warm, photo-first, calm. Big real photography; white space; one green accent.
The UI sells the HOME; the green proof (checks, can-I-buy, escrow) sells the TRUST.
Never: dark/gold luxury theme, neon, glassy "AI" gradients, clutter, stock-AI illustrations, "world's first AI" copy.

## Tokens
Colours
- bg #ffffff · surface-2 #f7f6f3 · surface-3 #efede8 · line #e8e6e1
- ink #1d1f1e · ink-2 #4a4f4c · muted #7a7f7b
- brand/green #0e7a55 · green-hover #0a6346 · green-soft #e5f3ec   (verified, primary buttons, eligible)
- amber #b86e10 · amber-soft #fdf2e2   (pending, in progress, sample, estimate)
- red #c03a2b · red-soft #fbe9e6      (not allowed, exception, frozen)
- dark band #1d1f1e (agent sections only)
Typography: "Plus Jakarta Sans" 400/500/600/700/800 only.
- H1 hero 56–72px / 800 / letter-spacing -0.04em / line-height 1.02
- H2 section 26–34px / 800 / -0.03em
- H3 card title 15–20px / 700
- body 15.5px / 1.5 · small 13–14px muted
Numbers: INR in lakh/crore (₹2.4 Cr, ₹85 L); AED/GBP/USD with international grouping (AED 1,950,000; short AED 1.95M).
Radius: cards/photos 18px · hero & big sections 28px · inputs 12px · pills 999px
Shadow: sm 0 6px 20px rgba(0,0,0,.08) · lg 0 16px 40px -12px rgba(0,0,0,.25)
Spacing scale: 4, 8, 12, 16, 20, 24, 32, 48, 56, 90 (section gap)
Container: max 1320px, padding 32px desktop / 16px mobile
Breakpoints: 480, 860, 1100

## Components (build once in src/components/ui, reuse everywhere)
- Header: logo left · nav (Buy, Rent, Sell, Map, Costs, For agents) · PassportPicker pill · CurrencyPicker pill · Sign in (dark pill). Sticky, white 96% + blur.
- MobileTabBar (≤860px): Explore, Map, Costs, Saved, Agents.
- HeroSearch: pill bar with fields Where | Budget | Bedrooms | Your passport + round green search button; overlaps hero photo by -38px; becomes 2-column card on mobile.
- CategoryRow: horizontal scroll, emoji/icon + label, active = ink text + 2px ink underline. Categories: All, 7/7 verified, Sea view, Near metro, Golden Visa, Villas, Family, Ready to move, Off-plan, Rental yield, Luxury.
- ListingCard: photo slider (arrows on hover, dots), VerifiedRing badge "6/7 verified" top-left, Heart top-right, "SAMPLE" tag when is_sample; below: area + price (bold), title, beds · baths · size · converted price, EligibilityChip.
- VerifiedRing: conic progress ring + "x/7 verified". 7/7 green; <7 amber text in lists.
- EligibilityChip: green "✓ You can buy here (freehold area)" / red "✗ Not allowed for non-resident foreigners (OCI can)" / amber "Conditions apply". Always clickable → shows rule + source link + rules version.
- CheckRow: icon · plain-language name · source on the right (green ✓ source / amber ⏳ in progress / red ⚠ exception). Tooltip explains the check in one sentence.
- CostBreakdown: line items + total in listing currency, converted total in user currency, donut chart (green = price, amber = govt fee, blue = agency, purple = trustee), note "Estimate — rules vX, reviewed DATE. Verify before paying."
- PriceBox (listing page sticky right column): price, converted price, EligibilityChip, CostBreakdown summary, primary "Book a video visit", secondary "Save", footer "🔒 Any deposit goes to a licensed escrow, never to Teyrano."
- MapView: Leaflet/MapLibre, white price pills with green dot; hover/active = ink pill, scale 1.12; list ↔ map hover sync; approximate location only.
- Gallery: 1 big + 2 small grid (desktop), single swipe (mobile), fullscreen viewer.
- Modal/Sheet: 24px radius, close button top-right, Esc closes, focus trapped; bottom sheet on mobile.
- Toast: dark pill bottom-center, 2.2s.
- EmptyState: soft surface-2 box, one bold line + one helpful line + action.
- Skeletons: same shape as the component, surface-3 shimmer.
- Badges: Sample (amber), Estimate (amber), Founding agent (green), Coming 2027 (white pill).
- CityTile: photo, gradient bottom, city name + one rule line ("NRIs can buy homes").
- AgentBand: dark section, photo right, green ticks.

## Motion
Subtle and purposeful: hero photo slow zoom-out (18s); check stamps pop in one by one when visible; floating proof card bobs 8px; cards lift shadow on hover. Respect prefers-reduced-motion (no animation).

## Copy tone
Short, plain, warm, specific. Say "You can buy here" not "Eligibility status: positive".
Never imply Teyrano is a broker or holds money. Every number that isn't official = "Estimate" or "Sample".
Buttons say what happens: "Book a video visit", "Save", "Reserve a Founding seat".

## Accessibility
WCAG 2.2 AA: contrast ≥ 4.5:1 for text, visible focus ring (2px green), all photos have alt text, every icon button has aria-label, keyboard works for slider, map list, modal. Hindi/Arabic: Arabic is RTL (mirror layout).

## Reference
design/reference/home_v3.html is the source of truth for look and feel. Match it; do not copy its demo JavaScript or sample data into production code.
```

---

## 3. docs/PAGES.md (all pages, mapped to slices)

```md
# Teyrano page map
Legend: P = page id · Slice = which build slice creates it · Auth = who can open it

| P | Route | Page | Main components | Slice | Auth |
|---|---|---|---|---|---|
| P01 | / | Home (hero, search, categories, verified grid, map teaser, check showcase, cost teaser, cities, steps, agent band) | HeroSearch, CategoryRow, ListingCard, MapView, CostBreakdown, CityTile | S00 shell → S03 data → S06 cost | public |
| P02 | /search | Results: grid + map split, filters, sort, "Only what I can buy" | ListingCard, MapView, filters | S03, S04 | public |
| P03 | /home/:id-:slug | Listing detail: gallery, facts, 7 checks, PriceBox, can-I-buy, similar, report | Gallery, CheckRow, PriceBox, EligibilityChip | S05, S06 | public (live only) |
| P04 | /buy/:city | City page (SEO): intro, rules, stats (estimate), top verified homes, FAQ | CityTile, ListingCard | S23 | public |
| P05 | /costs | Cost calculator (standalone) | CostBreakdown | S06 | public |
| P06 | /can-i-buy | Can-I-buy checker | EligibilityChip | S06 | public |
| P07 | (modal) | Sign in + 3-step onboarding | Modal | S01 | public |
| P08 | /account | Profile, notifications, privacy (export/delete) | forms | S01, S14, S21 | signed in |
| P09 | /journey | Saved · Visits · Offers · Watch for me | ListingCard, status chips | S07, S08, S09, S18 | signed in |
| P10 | (modal) | Book a visit (two time zones) | Modal | S08 | signed in |
| P11 | (modal) | Make an offer (escrow message) | Modal | S09 | signed in |
| P12 | /sell | Owner listing wizard | wizard | S10 | owner |
| P13 | /pro/onboarding | Agent licence onboarding | forms | S02 | agent |
| P14 | /pro | Agent dashboard: leads, visits, offers | KPI cards, lists | S02, S08, S09 | agent |
| P15 | /pro/listings | Agent listings + wizard | wizard, table | S10, S11 | agent |
| P16 | /pro/billing | Plans, invoices | cards | S15 | agent |
| P17 | /pro/import | Consent-only import | form, preview | S25 | verified agent |
| P18 | /admin | Ops: review queue, document viewer | table, viewer | S12 | reviewer/admin |
| P19 | /admin/safety | Safety desk | table | S13 | reviewer/admin |
| P20 | /admin/rules | Tax rules & eligibility versions | table, editor | S06 | reviewer/admin |
| P21 | /admin/agents | Agent approvals | table | S02 | admin |
| P22 | /admin/analytics | Funnel, SLAs | charts | S20 | admin |
| P23 | /how-we-verify, /about, /partners, /press, /contact | Trust pages | content | S19 | public |
| P24 | /help | FAQ + callback | content, form | S19 | public |
| P25 | /legal/* | Terms, Privacy, Cookies, Not-a-broker, Refund, Grievance | content | S19 | public |
| P26 | /404, error, offline | System states | EmptyState | S00 | public |

Rule: a page is "done" only when it has loading, empty, error, signed-out and mobile states, and matches DESIGN.md.
```

---

## 4. Prompts for Qoder (run in this order)

### 4.1 Qoder · D1 · Design system + components (no features, no database)

```
You are the implementation owner for Teyrano. Task: build ONLY the design system and shared UI components. No database, no API, no business features.

READ FIRST: AGENTS.md, docs/DESIGN.md, docs/PAGES.md, and open design/reference/home_v3.html (the approved look).

STEP 0 — Inspect the repo and show a plan (files you will create). Wait for "go".

BUILD
1. Design tokens from docs/DESIGN.md (CSS variables or Tailwind theme): colours, font, radius, shadows, spacing, breakpoints.
2. Components in src/components/ui with typed props: Header, MobileTabBar, HeroSearch, CategoryRow, ListingCard, VerifiedRing, EligibilityChip, CheckRow, CostBreakdown, PriceBox, Gallery, MapView (accepts a list of points; approximate locations only), Modal/Sheet, Toast, EmptyState, Skeleton, Badge, CityTile, AgentBand, Footer.
3. Money formatting helpers: formatINR (lakh/crore), formatAED/GBP (international), convert(amount, from, to, fxRate) — pure functions with unit tests.
4. A /dev/ui page (dev only) showing every component in every state (loading, empty, error, verified 7/7, 5/7, not allowed, sample, estimate, mobile).
5. Accessibility: focus ring, aria-labels on icon buttons, keyboard for slider/modal, prefers-reduced-motion.

TESTS: unit tests for money helpers; Playwright screenshot of /dev/ui at 1280px and 375px; axe check on /dev/ui with 0 serious issues.

ACCEPTANCE CRITERIA
AC1 /dev/ui shows every component and state listed above and visually matches design/reference/home_v3.html (colours, font, radius, spacing).
AC2 ₹ 8,50,00,000 renders "₹8.5 Cr"; AED 1950000 renders "AED 1.95M" short and "AED 1,950,000" long.
AC3 No horizontal scroll at 375px; MobileTabBar shows below 860px.
AC4 axe: 0 serious/critical issues; all icon buttons have labels.
AC5 No hard-coded colours outside the token file.

COMMIT on branch ui/design-system: "feat(ui): design system and shared components". Write docs/slices/D1.md. Do not build any page beyond /dev/ui.
```

### 4.2 Qoder · D2 · Homepage shell (static, sample data)

```
Build ONLY page P01 (/) from docs/PAGES.md using the D1 components, matching design/reference/home_v3.html section by section: hero with photo + floating proof card, HeroSearch, CategoryRow, "Verified homes in {city}" grid with city tabs, map split, Teyrano check showcase, cost teaser, city tiles, 3 steps, agent band, footer.

Data: read from a single typed sample file src/data/sample.ts (every item is_sample: true, shows the SAMPLE badge). S03 will replace it with the database — keep the data shape identical to the listings table in the Prompt Pack (S03).
Passport + currency pickers live in a small global store (persist to localStorage); EligibilityChip uses a pure function canBuy(passport, listing) with a TODO to switch to the eligibility table in S06.
Search submit routes to /search?city=&budget=&beds=&passport= (page can be a placeholder for now).

Plan first, wait for "go".
ACCEPTANCE CRITERIA
AC1 Looks like the reference at 1280px and 375px (Playwright screenshots attached).
AC2 Category and city tabs filter the grid; empty state appears when nothing matches.
AC3 Switching passport to British changes Mumbai/Bengaluru cards to "✗ Not allowed… (OCI can)"; Dubai stays "✓".
AC4 Hovering a list row highlights its map pin and vice-versa; map loads only when its section is near the viewport.
AC5 Lighthouse mobile: LCP < 2.5s, CLS < 0.1 (hero image optimised and preloaded); axe 0 serious.
Commit on branch ui/home: "feat(ui): homepage".
```

### 4.3 Line to add at the end of EVERY slice prompt (S00–S27)

```
UI RULES: Build the page(s) for this slice listed in docs/PAGES.md using ONLY components from src/components/ui and tokens from docs/DESIGN.md. If a new component is needed, add it to src/components/ui and to /dev/ui. Each page must have loading, empty, error, signed-out and 375px mobile states, and attach Playwright screenshots (1280px + 375px) to docs/slices/SNN.md.
```

### 4.4 Qwen · RD · Design & UX review (run after D1, D2 and any UI-heavy slice)

```
You are a senior product designer reviewing one Teyrano UI change. Teyrano is a cross-border home-buying platform (India ⇄ UAE). The look is "Airbnb × Zillow, with proof": photo-first, warm, one green accent (#0e7a55), Plus Jakarta Sans. Teyrano's unique parts must stand out: passport-based "Can I buy?", 7 sourced checks, true cost in the buyer's currency, deposit locked with licensed escrow. Never dark/gold, never clutter, never imply Teyrano is a broker or holds money; non-official numbers say "Estimate"/"Sample".

I'm pasting: docs/DESIGN.md, the page's entry in docs/PAGES.md, screenshots at 1280px and 375px, and the diff.

Review: (1) match with DESIGN.md tokens and components (list any hard-coded styles), (2) visual hierarchy — is the unique Teyrano proof visible within the first screen?, (3) mobile layout, (4) missing states (loading/empty/error/signed-out), (5) accessibility (contrast, focus, labels, keyboard), (6) copy tone and labels, (7) consistency with earlier pages.
OUTPUT: findings table (Severity | Where | Problem | Exact fix), a list of 3 quick wins, verdict PASS or CHANGES REQUIRED.
```

---

## 5. Order of work in Qoder (with lots of pages and features)

1. K1 → K2 → K3 (inspect, rules, architecture review): from the Prompt Pack
2. **D1 design system → Qwen RD → fix**
3. **D2 homepage → Qwen RD → fix**
4. S00 → S13 one by one (each slice builds its pages from PAGES.md using the same components)
5. Every Friday: Qoder L3 status prompt + Qwen L4 gap finder ("what's left?")

Never ask Qoder for "all pages". One page group per slice keeps it consistent and testable.

## 6. Signature components (added 4 Nov). These make the Zillow-style layout uniquely Teyrano

Add these to docs/DESIGN.md → Components, and build them in D1:

- **LensBar** (under the header, every buyer page): "👁 Viewing as 🇮🇳 Indian (NRI) · Prices shown all-in, fees included, in ₹ · Change", plus a switch "Only homes I can buy". Changing the passport or currency re-renders every price, chip and map pin site-wide.
- **ProofBar** (replaces a generic "verified" badge on every photo): 7 thin segments across the top of the photo (white = passed, amber = in progress), with the label "All 7 checks passed" or "5 of 7 checks · 2 in progress". Hovering a segment shows the check's name.
- **AllInPrice** (main price everywhere, including cards, map pins and list rows): green "ALL-IN" tag + total including govt. fees, agency and trustee, in the user's currency. The list price is shown small: "list AED 1.95M". Uses the same pure cost function as S06.
- **Ineligible state**: cards the user's passport can't buy are greyed out (photo desaturated) with a red chip. Their map pins turn grey. The card is never hidden unless the switch is on.
- **CompareTray + CompareTable** (cross-city): "+ Compare" on cards, up to 3 homes, mixing cities. A dark tray appears at the bottom. The table rows are: Can you buy?, Checks, List price, All-in cost (tagged "Lowest"), Govt. fees, All-in per sq ft (tagged "Best value"), Bedrooms.

Acceptance criteria to add to S03/S05/S06:
1. Switching passport UK ↔ India changes the chips, the grey state and the pin colours on Mumbai/Bengaluru without a reload.
2. The all-in price on the card equals the total on the listing page and in the compare table (same function; unit test).
3. The ProofBar segment count always equals the number of verified checks; the label count of "in progress" = 7 − verified.
4. The compare table works across currencies (AED + INR homes) and shows totals in the user's currency with the FX date.

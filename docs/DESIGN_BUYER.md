# Teyrano Buyer App Design System (v3 — "Airbnb × Zillow, with proof")

This is the design contract for the public BUYER app (`frontend/browse.html`,
`src/browse/*`, `src/components/ui/*`). It is scoped to that surface only. The
signed-in workspace console keeps its own token set in `docs/DESIGN.md`. Both surfaces
now carry the same v3 brand green `#0e7a55` (task R2 moved the console onto it); the two
token files stay separate, so a change to one cannot silently restyle the other.

Honesty overlay (from `.qoder/rules/ai-honesty.md` + `.qoder/rules/design-audit.md`):
the default `/browse.html` catalogue reads active listing rows, recorded check results,
and server-generated cost estimates from the public API. Those records are not proof of
independent verification; there is still no connected registry, passport-eligibility,
viewing, escrow or payment service. The former 13-home experience remains at
`/browse.html?preview=sample`; every fixture there is `is_sample: true` and MUST show a
`SAMPLE` chip, and every non-official number says `Estimate`. `design_audit.py` enforces
the preview labels and buyer copy guard.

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
- PriceBox (listing page sticky right column): price, converted price, EligibilityChip, CostBreakdown summary, primary "Book a video visit", secondary "Save", footer escrow line worded as designed-not-live.
- MapView: white price pills with green dot; hover/active = ink pill, scale 1.12; list ↔ map hover sync; approximate location only. This pass is a self-contained SVG/CSS pin layer (no live tile server); real Leaflet/MapLibre is a follow-up.
- Gallery: 1 big + 2 small grid (desktop), single swipe (mobile), fullscreen viewer.
- Modal/Sheet: 24px radius, close button top-right, Esc closes, focus trapped; bottom sheet on mobile.
- Toast: dark pill bottom-center, 2.2s.
- EmptyState: soft surface-2 box, one bold line + one helpful line + action.
- Skeletons: same shape as the component, surface-3 shimmer.
- Badges: Sample (amber), Estimate (amber), Founding agent (green), Coming 2027 (white pill).
- CityTile: photo, gradient bottom, city name + one rule line ("NRIs can buy homes").
- AgentBand: dark section, photo right, green ticks.
- LensBar (under the header, every buyer page): "Viewing as <passport> · Prices shown all-in, fees included, in <currency> · Change", plus a switch "Only homes I can buy". Changing passport/currency re-renders every price, chip and map pin site-wide.
- ProofBar (on every photo): 7 thin segments (green = passed, amber = in progress) with a label; sample-marked. Segment count always equals the checks shown; in-progress count = 7 − passed.
- AllInPrice (main price everywhere): green "ALL-IN" tag + total including fees, in the user's currency; list price shown small. Uses the same pure cost function everywhere.
- Ineligible state: cards the passport cannot buy are desaturated with a red chip; their pins turn grey. Never hidden unless the "Only homes I can buy" switch is on.
- CompareTray + CompareTable: "+ Compare" on cards, up to 3, cross-city/cross-currency; totals in the user's currency with the FX date.

## Motion
Subtle and purposeful: hero photo slow zoom-out (18s); check stamps pop in one by one when visible; floating proof card bobs 8px; cards lift shadow on hover. Respect prefers-reduced-motion (no animation).

## Copy tone
Short, plain, warm, specific. Say "You can buy here" not "Eligibility status: positive".
Never imply Teyrano is a broker or holds money. Every number that isn't official = "Estimate" or "Sample".
Buttons say what happens: "Book a video visit", "Save", "Reserve a Founding seat".

## Accessibility
WCAG 2.2 AA: contrast ≥ 4.5:1 for text, visible focus ring (2px green), all photos have alt text, every icon button has aria-label, keyboard works for slider, map list, modal. Hindi/Arabic: Arabic is RTL (mirror layout).

## Reference
design/reference/home_v3.html (repo root) is the pack's approved homepage design, filed 4 Nov. Match its look and feel; do not copy its demo JavaScript or sample data into production code — the shipped build keeps its own honest sample-data labels (design_audit.py enforces this).

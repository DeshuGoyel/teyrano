# Design

Teyrano design system **v3** — "Airbnb × Zillow, with proof". Warm, photo-first,
calm: big real photography, white space, one green accent. The UI sells the **home**;
the green proof (checks, can-I-buy, escrow) sells the **trust**. Never a dark/gold
luxury theme, never neon, never glassy "AI" gradients, never clutter, never stock-AI
illustration, never "world's first" copy. Mobile-first — design 360px first.

The mechanical rules live in `.qoder/rules/design-audit.md` and are enforced by
`frontend/scripts/design_audit.py`, which **fails the build**.

## Tokens (authoritative)

| Role | Value | Use |
|---|---|---|
| page / bg | `#FFFFFF` | body, main area, cards, sidebar, menus |
| surface-2 | `#F7F6F3` | inset strips, table headers, row tints, hovers |
| surface-3 | `#EFEDE8` | deepest inset, skeleton shimmer |
| line | `#E8E6E1` | borders |
| line-2 | `#D4D0C7` | stronger borders, inputs (retained; v3 defines none) |
| ink | `#1D1F1E` | headings, primary text, dark band |
| ink-2 | `#4A4F4C` | body |
| muted | `#5C615D` | secondary text — see "Where the console deviates" |
| brand | `#0E7A55` | fills, primary buttons, accent bar, focus ring |
| brand-hover | `#0A6346` | hover fill, and green *text* |
| brand-soft | `#E5F3EC` | active nav, positive chip; its border tone is `#AFD5C6` |
| amber | `#B86E10` fill · `#9A5B00` text, on `#FDF2E2` | pending, in progress, sample, estimate |
| red | `#C03A2B` fill · `#8E2A21` text, on `#FBE9E6` | not allowed, exception, frozen |
| teal | `#0F766E` on `#E6F4F1`, line `#B9D9D4` | sparse secondary (shared-with-family) |

- **Radius:** cards/photos 18px · hero & big sections 28px · inputs 12px · pills 999px.
- **Shadow:** sm `0 6px 20px rgba(0,0,0,.08)` · lg `0 16px 40px -12px rgba(0,0,0,.25)`.
- **Spacing:** 4, 8, 12, 16, 20, 24, 32, 48, 56, 90 (section gap). Container max
  1320px, padding 32px desktop / 16px mobile. **Breakpoints:** 480, 860, 1100.
- **Numbers:** INR in lakh/crore (₹2.4 Cr, ₹85 L); AED/GBP/USD with international
  grouping (AED 1,950,000; short AED 1.95M).

Tailwind maps these in `frontend/tailwind.config.js` **by role, not a numbered ramp**:
`background.{DEFAULT,secondary,card,elevated}`, `ink.{DEFAULT,2,muted}`,
`line.{DEFAULT,strong}`, `brand.{DEFAULT,hover,soft,line}`, `amber`, `danger`, `teal`,
`accent`. There is no `serif` family key and no dead brand scale. Semantic colour
carries meaning only: green = brand/positive, amber = caution, red = error,
teal = secondary. Colour is never decoration.

## Where the console deviates from the v3 sheet (measured, not taste)

Two v3 values do not clear WCAG AA as *text*, so the console uses a darker value for
text and keeps the sheet value for fills. The audit's mute floor was **not** lowered to
accommodate the spec. Ratios below are worst-case, measured against `#FFFFFF` and
`#F7F6F3` (the two surfaces text actually lands on).

| Sheet value | As text | Console text value | Why |
|---|---|---|---|
| muted `#7A7F7B` | 4.08:1 / 3.71:1 | `#5C615D` → 6.32:1 / 5.48:1 | AA needs 4.5:1 at body size. The floor stays at `#5F646D`; anything lighter fails the gate. |
| amber `#B86E10` | 3.98:1 / 3.60:1 | `#9A5B00` → 5.42:1 / 4.75:1 | `#B86E10` is still correct for fills, icons and rings — only *text* moves down. |
| red `#C03A2B` | 5.41:1 / 4.64:1 | `#8E2A21` for 10–12px error text | Passes at body size, thin at the small sizes this product uses a lot. |

Console **geometry stays as-is**: the 18/28 radius and the two v3 shadows are the
public-app treatment and land with task P1. R2 was a token swap, so the console keeps
its current radii and the weightless near-black shadow scale (4–18% alpha).

## Type

- **One family: Plus Jakarta Sans**, 400/500/600/700/800 only. The console downloads no
  other face, and `design_audit.py` fails if the retired serif or its font URL reappears
  in a console surface or a design doc.
- The `font-display` role is **weight and negative tracking**, not a second typeface:
  H1 hero 56–72px / 800 / -0.04em / line-height 1.02 · H2 section 26–34px / 800 /
  -0.03em · H3 card title 15–20px / 700 · body 15.5px / 1.5 · small 13–14px muted.
- **Mono:** ui-monospace stack (numbers, ids, currency codes).

## Components (console)

App shell (`components/layout/AppShell.tsx`) with sidebar nav + sticky demo banner; a
page heading on every view, including its empty and error states. Cards are white on a
white page, separated by `line` plus the weightless shadow scale — in v3 a tint means
"inset", never "card". Chips and pills carry status; touch targets ≥ 44px. One accent
(`#0E7A55`); the only gradient in the console is the deliberate surface-2→white photo
placeholder.

## Signature components (buyer app — specified here, built later)

These are what make the layout uniquely Teyrano. They are in the design system, **not
in the codebase yet**: none of them exists in the console today, and each lands with the
slice that builds and tests it (D1, then P1/S03/S05/S06). Documenting them here keeps the
console and the buyer app from drifting apart, and keeps "designed" separate from "built".

- **LensBar** (under the header, every buyer page): "Viewing as Indian (NRI) · Prices
  shown all-in, fees included, in ₹ · Change", plus a switch "Only homes I can buy".
  Changing the passport or currency re-renders every price, chip and map pin site-wide.
- **ProofBar** (replaces a generic "verified" badge on every photo): 7 thin segments
  across the top of the photo (white = passed, amber = in progress) labelled "All 7
  checks passed" or "5 of 7 checks · 2 in progress". Hovering a segment shows the check's
  name, and the segment count always equals the number of verified checks.
- **AllInPrice** (the main price on cards, map pins and list rows): a green "ALL-IN" tag
  with the total including government fees, agency and trustee in the user's currency,
  and the list price small underneath ("list AED 1.95M"). Same pure cost function as the
  cost calculator, so the card total, listing page and compare table always agree.
- **EligibilityChip**: green "You can buy here (freehold area)" / red "Not allowed for
  non-resident foreigners (OCI can)" / amber "Conditions apply". Always clickable to the
  rule, its source link and the rules version.
- **Ineligible state**: cards the user's passport cannot buy are greyed out (photo
  desaturated) with a red chip, and their map pins turn grey. The card is never hidden
  unless the "only what I can buy" switch is on.
- **CompareTray + CompareTable** (cross-city): "+ Compare" on cards, up to 3 homes mixing
  cities, dark tray at the bottom. Rows: Can you buy?, Checks, List price, All-in cost
  (tagged "Lowest"), Govt. fees, All-in per sq ft (tagged "Best value"), Bedrooms.
- **VerifiedRing**: conic progress ring with "x/7 verified" — 7/7 green, fewer than 7
  amber in lists.
- **CheckRow**: icon · plain-language name · source on the right (green ✓ source /
  amber ⏳ in progress / red ⚠ exception), one-sentence tooltip.
- **CostBreakdown**: line items and total in the listing currency, converted total in the
  user's currency, donut (green = price, amber = govt fee, blue = agency, purple =
  trustee), captioned "Estimate — rules vX, reviewed DATE. Verify before paying."
- **PriceBox** (listing page, sticky right column): price, converted price,
  EligibilityChip, CostBreakdown summary, primary "Book a video visit", secondary "Save",
  footer "Any deposit goes to a licensed escrow, never to Teyrano."
- **MapView** pins: white price pills with a green dot; hover/active is an ink pill at
  scale 1.12; list ↔ map hover stays in sync; location is approximate only.

## Copy tone

Short, plain, warm, specific. "You can buy here", not "Eligibility status: positive".
Never imply Teyrano is a broker or that it holds money. Every number that is not official
is labelled "Estimate" or "Sample". Buttons say what happens: "Book a video visit",
"Save", "Reserve a Founding seat". Loading / empty / error / signed-out states are
written, not stubbed.

## Honesty-in-UI (load-bearing, guard-enforced)

- The public `index.html` renders a hardcoded `HOMES` array. The
  `#preview-notice` banner and the `Example` chip on every card **must stay**
  while the catalogue is fixtures. Removing them is a build failure.
- Action buttons must not report side effects that don't happen: a toast may not
  say "Offer sent"/"Deposit paid" when nothing is connected. Unbuilt = "designed
  to …" with the missing piece named.
- `VITE_USE_MOCK` demo data is fabricated, so it is labelled: sticky "Demo data"
  banner, nav tag "Demo", honest sign-in caption. `design_audit.py` fails if the
  label disappears while the opt-in exists; it also fails on a `localhost` API
  base baked into a shipped bundle.

## Review order

Correct data → correct state coverage (loading/empty/error/disabled) → contrast &
focus → copy → spacing/rhythm. Never start at the palette.

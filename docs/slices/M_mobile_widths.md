# M — Mobile widths: the layout audit the plan did not contain

Done 2026-11-06 on branch `fix/mobile-labs-header-and-nav` (off `master` at `08de3c9`).
Follow-up slice: the four-slice Market-Ready Build was merged and this is the answer to
"is it actually mobile?", which no gate in that build measured end-to-end.

## What was measured, and how

Two passes, because they catch different things:

1. **Populated sweep against the real stack** (dev server + seeded Dubai/Mumbai backend,
   signed in as the seeded owner): all 18 console views at 360 and 390, and every public
   page in both skins. Chosen because an empty state never overflows and a populated
   table does — a stubbed e2e would have shown a clean bill of health for layouts that
   only break once real listings arrive.
2. **The durable gate** (`frontend/e2e/mobile-responsive.spec.ts`) against the built
   bundle, so the finding cannot rot.

Result: the console was clean — **0px of sideways scroll on all 18 views at 360 and 390,
zero `pageerror`**, including the deal room and CRM wired in Slice 1. The public pages
were clean except one: **`labs.html`**.

## The defect (labs.html, pre-existing, not introduced by dark mode)

* 45px of unreachable blank past the right edge on **every** route — the header was one
  unbreakable flex row (`gap:28px`, language chip + journey chip + "For agents" = 405px
  in a 328px box).
* 101px on the landing route — the long hero CTA is `.btn`, which is
  `white-space:nowrap` by design, and 445px of text does not care about the viewport.
* And, found while fixing it: `.mainnav` was `display:none` below 1000px **with no
  replacement**, so on a phone Buy / Rent / Sell / World map had no route at all from a
  results page. The hamburger that the console has does not exist on this page.

`git diff 335ceaf 08de3c9 -- frontend/public/labs.html` touches only theme variables, the
boot script and dark overrides — no layout rule. So this predates Slice 3 and the dark
work neither caused nor masked it.

## The fix

* Header below 600px becomes two rows: brand + controls, then the primary nav as a rail
  that scrolls inside itself (the same `overflow-x:auto` + hidden-scrollbar pattern the
  page already uses for `.cats` and `.snav`). Controls tighten (`.sp` spacer dropped,
  `margin-left:auto` on `.hdr-r`, smaller chip/CTA padding) so row one fits 328px.
* `.mainnav` stays reachable at every width: the 1000px block now turns it into the rail
  instead of switching it off.
* The hero CTA gets a `herocta` hook and wraps below 600px instead of running off.
* **One number for the sticky offset.** `--hdrh` was written as `68px` in three rules
  (`.fbar`, `.snav`, `.mapcol`) plus `.ls`'s `scroll-margin-top:130px`. A two-row phone
  header is 104px, so all of them would have been stuck under the chrome. They now read
  the variable, and `syncStickyOffset()` publishes the height the browser actually laid
  out after each render and on resize — measured, not guessed.

## Gate added, and watched biting

`frontend/e2e/mobile-responsive.spec.ts` (30 tests): every shipped HTML page enumerated
**from disk** (root + `public/`, so a new page cannot be forgotten), each held to
`scrollWidth === clientWidth` at 360px in light and dark; `meta[viewport]` present on
each; the six labs preview routes; the nav rail's four destinations scrolled into view
and clicked; the hero CTA inside the viewport; and `.fbar`'s top against `.hdr`'s bottom
after scrolling — the relationship `--hdrh` encodes, asserted rather than trusted.

Falsify-first (rule 9), each mutation reverted after it fired:

| Injected regression | Detector that failed |
| --- | --- |
| `.mainnav{display:none}` at ≤600 | "the primary nav is reachable" |
| hero CTA wrap rule removed | "the long hero CTA wraps…" **and** the `/labs.html` sideways-scroll test |
| `--hdrh:68px` + `syncStickyOffset()` neutered | "the sticky filter bar sits below the header" |

A first draft of the gate asserted "no element may extend past the edge" and failed on
`/browse.html` with `overflow: 0` — gallery slides inside an `overflow:hidden` box and an
off-canvas `position:fixed` drawer. That is a layout choice, not a broken page, so the
helper now reports those as diagnostics only and asserts the page-level contract. A gate
that cries wolf gets ignored, which is worse than no gate.

## Honesty notes

- **The stale-`dist` trap was hit again, in this slice's own gate run.** `reuseExistingServer`
  kept the preview serving the build from the falsify-first injection, so the sticky test
  failed *after* the source had been reverted. The source was correct; the artifact was
  not. Rebuild, then re-run — `dist/labs.html` was grepped to prove which version was
  actually being served before believing either result.
- At **320px** the page no longer scrolls sideways (measured 0px), but the header wraps to
  three rows (142px). `syncStickyOffset()` keeps the stuck elements lined up whatever the
  row count; the 320px header is not pretty and is not claimed as fixed. The contract
  width this repo demands is 360.
- `browse.html` is checked for sideways scroll in dark but not asserted to flip skins:
  `src/browse` is documented light-only.
- Nothing here changes a capability claim. The labs page still carries its design-preview
  notice, and no copy was upgraded from "designed to" to live.

## Gate table (run on this slice, 2026-11-06)

| Gate | Result |
| --- | --- |
| design_audit | 0 findings |
| seo_audit | 0 failures (5 warnings, pre-existing) |
| eslint | 0 errors, 23 warnings (all pre-existing) |
| vitest | 78 passed |
| build (tsc + vite) | ok |
| e2e full suite | **114 passed, 2 skipped** (was 84 + 2; +30 from this gate) |
| backend pytest | 368 passed (no backend code touched) |
| L3 deep review | 0 findings |

Evidence: `frontend/design-evidence/labs-360-light.png`, `frontend/design-evidence/labs-360-dark.png`.

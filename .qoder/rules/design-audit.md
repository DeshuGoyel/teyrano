---
trigger: glob
globs: frontend/src/**/*.{ts,tsx,css},frontend/*.html,frontend/tailwind.config.js
---

# Teyrano Design Audit

Applies to every change in the frontend. Run `python frontend/scripts/design_audit.py`
before declaring a UI task done — it measures contrast, focus rings and accessible
names mechanically, so "it looks fine" is never the evidence.

## Non-negotiables

1. **Contrast.** Text/background pairs must clear 4.5:1 at body size, 3:1 at 24px+.
   Small text (9–11px) is where this product fails most, so check it explicitly.
   Never introduce a grey lighter than `#5F646D` for real content. Placeholder text
   is content to a screen reader — same floor. The floor is deliberately darker than the
   v3 sheet's muted `#7A7F7B`, which measures 4.08:1 on white and 3.71:1 on surface-2:
   the console's muted token is `#5C615D` (6.32:1 / 5.48:1). Do not "align" the floor to
   the sheet — that weakens the only rule that catches washed-out text.
2. **Focus must survive.** The global `:focus-visible` ring in `index.css` is
   `!important` on purpose. Do not add `focus:outline-none`, and do not remove the
   `!important` — a class-based `focus:outline-none` outranks an element selector and
   silently kills the ring on every field in the console.
3. **Icon-only buttons need `aria-label`.** A visible text label counts as a name;
   an icon alone does not. The name has to exist where the control is the only route to
   something: under `md:` the hamburger is the *only* way a phone user opens the drawer
   that holds all fourteen console views, so it is named, it carries `aria-expanded`, and
   its drawer is a real dialog (focus moves in, Tab cannot leave it, Escape and the
   backdrop close it) that renders the same `Demo`/`Live` provenance tag the sidebar shows.
4. **One accent, one family.** `#0E7A55` is the only brand green in the console. No
   gradient, no second hue, no glow. Type is Plus Jakarta Sans 400–800 only — there is no
   display serif any more, and `design_audit.py` fails on a retired face or a retired
   paper token reappearing in a console surface or a design doc.
5. **No motion without a job.** `animate-pulse` is allowed only on a genuinely live
   state (e.g. the typing indicator). Never on static status chips. No `animate-ping`.
6. **Every view has a page heading**, including its empty and error states. A view
   that starts with an empty-state card and no title is unfinished.
7. **Never fabricate data.** Show `—`, an empty state, or a real API value. A disabled
   control with an honest caption beats a working-looking fake one. Opt-in demo data
   (`VITE_USE_MOCK`) *is* fabricated, so the sticky `Demo data` banner in `AppShell.tsx`
   and the caption on the sign-in form are part of the design system, not decoration —
   the audit fails if the label disappears while the opt-in still exists. Same in
   reverse: never bake a `localhost` API base into a shipped bundle.
8. **The public landing page is a claim about the product.** `frontend/index.html`
   renders a hardcoded `HOMES` array and generated market figures, so its preview
   notice, the `Example` chip on every card, the sample-data captions on the market
   KPIs and the *designed to* wording on escrow are load-bearing. The audit fails on
   capability phrases the backend does not implement (KYC/registry/passkeys/27
   languages) — reword the copy, do not extend the list.
9. **A gate that matches nothing is worse than no gate.** The icon-only rule above ran
   on a regex that scanned a tag with `[^>]`, which stops at the `>` inside `=>`, so every
   button written as `onClick={() => …}` was invisible to it — seven unnamed controls
   shipped while the section printed *clean*. When you add or edit a detector, mutate the
   exact thing it claims to catch, confirm the audit exits non-zero naming that file and
   line, then revert. A run with no findings is only evidence once you have watched it bite.
10. **Shipped HTML must actually run.** `index.html` is one inline classic script of
   ~274k characters, and nothing in the toolchain parses it: Vite copies an inline
   `<script>` through untouched, `tsc` only reads `src/`, and a contrast/copy audit is
   textual. One unescaped apostrophe in one string made the whole public app a banner
   over an empty `#root` with every gate green. `design_audit.py` now runs
   `node --check` on every inline script of every shipped page, and the Playwright
   public journey asserts `#root` rendered on each main route with zero `pageerror`.
   Never replace either with "it looks fine".

## Token map

| Role | Value | Use |
|---|---|---|
| page | `#FFFFFF` | body, main area, cards, sidebar, menus |
| surface-2 | `#F7F6F3` | inset strips, table headers, row tints, hovers |
| surface-3 | `#EFEDE8` | deepest inset, skeleton shimmer |
| line | `#E8E6E1` | borders |
| line-2 | `#D4D0C7` | stronger borders, inputs (retained; v3 defines none) |
| ink | `#1D1F1E` | headings, primary text, dark band |
| ink-2 | `#4A4F4C` | body |
| muted | `#5C615D` | secondary text — the floor above still applies |
| brand | `#0E7A55` | fills, accent bar, focus |
| brand-hover | `#0A6346` | green *text*, hover fill |
| brand-soft | `#E5F3EC` | active nav, positive chip (`#AFD5C6` as its border) |
| warn | `#9A5B00` text on `#FDF2E2`, `#B86E10` fill | amber chip |
| danger | `#8E2A21` text on `#FBE9E6`, `#C03A2B` fill | rose chip |

In v3 a tint means *inset*, never *card*: cards are white on a white page and are
separated by `line` plus shadow. Semantic colour carries meaning only: green =
brand/positive, amber = caution, red = error, teal = secondary. Do not use colour as
decoration.

## Traps that have already bitten this codebase

- **Dark-skin tokens survive a theme flip.** A near-white ink (`#EEF1EF`) mapped onto a
  light page becomes invisible. After any theme change, grep for the old hex set and
  re-measure — do not trust that a recolour is complete. `design_audit.py` now carries a
  retired-token list for exactly this, so the grep is a gate instead of a habit.
- **A page colour is also an inset colour.** The retired paper tone was used for both the
  page and the strips inside white cards. A mechanical page→white swap therefore turns
  every table header and footer strip into white-on-white; after a surface swap, sort the
  old token's sites into page/chrome (stay white) and inset (become surface-2).
- **`bg-black/40` is not one thing.** As a modal scrim over content it is correct
  (`rgba(29,31,30,.4)`). As an inline panel or chip it becomes a grey box with
  unreadable text. Only convert scrims that sit on `fixed inset-0`.
- **A translucent brand tint is not a fill.** `bg-[#0E7A55]/20` needs dark green text,
  not the white text its opaque sibling uses. A 10% tint under 11px text is the pair that
  fails first.
- **Mid-tone brand green fails as text.** `#2AA37F`-class greens hit ~2.7:1 on mint
  chips, and the v3 brand `#0E7A55` itself drops to 4.33:1 on a 10% tint at 11px. Green
  *text* is `#0A6346`; green *fills* are `#0E7A55`. The same trap is on the amber side:
  v3 `#B86E10` measures 3.98:1, so amber *text* is `#9A5B00`.
- **Shadows must stay weightless.** Use the `boxShadow` scale in `tailwind.config.js`
  (near-black at 4–18% alpha, ink triple `rgba(29,31,30,…)`). Dark-skin glows read as dirt.
- **`hidden` is not "not there" to a mouse, but it is to `getByRole`.** The console sidebar
  is `hidden md:flex`, so at 360px a role query for a nav button only matches the drawer —
  which is exactly the assertion you want, as long as the drawer itself is reachable by
  name. A hamburger whose only label is a `<Menu/>` icon makes every mobile journey fail
  at the first click, and no desktop test will notice.
- **`[^>]` does not mean "until the tag ends".** JSX attribute values contain `=>`.
  Track brace depth or parse properly; see non-negotiable 9 for what believing it cost.

## Review order

Correct data → correct state coverage (loading / empty / error / disabled) → contrast
and focus → copy → spacing and rhythm. Never start at the palette.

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
   is content to a screen reader — same floor.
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
4. **One accent.** `#0F5C48` is the only brand green in the console. No gradient,
   no second hue, no glow.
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
| page | `#F6F5F2` | body, main area |
| surface | `#FFFFFF` | cards, sidebar, menus |
| surface-2 | `#F1EFEA` | inset strips, row tints, hovers |
| hairline | `#E6E3DC` | borders |
| hairline-2 | `#D4D0C7` | stronger borders, inputs |
| ink | `#15171A` | headings, primary text |
| ink-2 | `#2A2E34` / `#3D4148` | body |
| mute | `#5F646D` | secondary text — the lightest allowed |
| brand | `#0F5C48` | fills, accent bar, focus |
| brand-deep | `#0B4738` | green text on paper, hover fill |
| brand-soft | `#E3F0EB` | active nav, positive chip |
| warn | `#9A5B00` on `#FCF2E2` | amber chip |
| danger | `#B4362B` on `#FBEAE7` | rose chip |

Semantic colour carries meaning only: green = brand/positive, amber = caution,
rose = error, teal = secondary. Do not use colour as decoration.

## Traps that have already bitten this codebase

- **Dark-skin tokens survive a theme flip.** A near-white ink (`#EEF1EF`) mapped onto
  paper becomes invisible. After any theme change, grep for the old hex set and
  re-measure — do not trust that a recolour is complete.
- **`bg-black/40` is not one thing.** As a modal scrim over content it is correct
  (`rgba(21,23,26,.4)`). As an inline panel or chip it becomes a grey box with
  unreadable text. Only convert scrims that sit on `fixed inset-0`.
- **A translucent brand tint is not a fill.** `bg-[#0F5C48]/20` needs dark green text,
  not the white text its opaque sibling uses.
- **Mid-tone brand green fails as text.** `#2AA37F`-class greens hit ~2.7:1 on mint
  chips. Green *text* is `#0B4738`; green *fills* are `#0F5C48`.
- **Shadows on paper must be weightless.** Use the `boxShadow` scale in
  `tailwind.config.js` (near-black at 4–18% alpha). Dark-skin glows read as dirt.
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

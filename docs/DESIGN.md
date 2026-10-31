# Design

Calm, premium, paper. Never a dark/gold theme, never cluttered, never an
"AI-generated" look. Mobile-first (design for 360px first). The mechanical rules
live in `.qoder/rules/design-audit.md` and are enforced by
`frontend/scripts/design_audit.py`, which **fails the build**.

## Tokens (authoritative)

| Role | Value | Use |
|---|---|---|
| page | `#F6F5F2` | body, main area |
| surface | `#FFFFFF` | cards, sidebar, menus |
| surface-2 | `#F1EFEA` | inset strips, row tints, hovers |
| hairline | `#E6E3DC` | borders |
| hairline-2 | `#D4D0C7` | stronger borders, inputs |
| ink | `#15171A` | headings, primary text |
| ink-2 | `#2A2E34` / `#3D4148` | body |
| mute | `#5F646D` | secondary text — **the lightest allowed for content** |
| brand | `#0F5C48` | fills, accent bar, focus ring |
| brand-deep | `#0B4738` | green *text* on paper, hover fill |
| brand-soft | `#E3F0EB` | active nav, positive chip |
| warn | `#9A5B00` on `#FCF2E2` | amber chip |
| danger | `#B4362B` on `#FBEAE7` | rose chip |
| clay/accent-2 | `#E8603C` on `#FBE8E5` | sparse secondary |

Tailwind maps these in `frontend/tailwind.config.js` (`background`, `brand.*`,
`obsidian.*`, `clay`, `accent`). Semantic colour carries meaning only: green =
brand/positive, amber = caution, rose = error. Colour is never decoration.

## Type

- **UI / body:** Plus Jakarta Sans.
- **Headings / display:** Instrument Serif (Georgia fallback).
- **Mono:** ui-monospace stack (numbers, ids).

## Components (console)

App shell (`components/layout/AppShell.tsx`) with sidebar nav + sticky demo
banner; page heading on every view (incl. empty & error); cards on `surface`
with `shadow-*` weightless scale (near-black 4–18% alpha, no glow); chips/pills
for status; touch targets ≥ 44px. One accent (`#0F5C48`); no gradients.

## Copy tone

Plain English, calm, specific. Numbers are labelled "Estimate" and trace to a
rule + reviewer + date. Loading / empty / error / signed-out states are written,
not stubbed.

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

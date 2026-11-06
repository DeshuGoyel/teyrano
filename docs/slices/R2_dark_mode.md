# R2 — Dark mode for the console and the public pages

Done 2026-10-29 on branch `feat/dark-mode-public-and-console` (off `master`),
ff-merged to `master` as `22d9969`. 16 files, +824/−66. (Not to be confused with
the earlier token slice `docs/slices/R2.md`; this is the dark skin on top of that
system.)

One AA-safe palette serves both halves of the product: the React console and the
static public pages. The sheet was written against measured contrast, not by
eyeballing a dark theme into existence, and the audit gate now measures the dark
pairs from the override sheet itself — a gate that matched nothing would have been
worse than no gate at all (rule 9, falsify-first - the injection proof is under
"Gate and evidence" below).

## The palette (every value contrast-verified before commit)

| Token | Light | Dark |
| --- | --- | --- |
| page | `#FFFFFF` | `#191C1B` |
| surface-2 | — | `#212524` |
| surface-3 | — | `#2A2E2C` |
| line / line-2 | — | `#343937` / `#454B48` |
| ink / ink-2 / muted | — | `#F2F4F2` / `#C9CEC9` / `#9AA19B` |
| brand text on dark | `#0E7A55` | `#62C9A0` |
| green-soft (+border) | — | `#1F3B2E` (`#2E5C46`) |
| amber text (+soft) | — | `#E2A93F` (`#3B2E17`) |
| red text (+soft) | — | `#F08A7E` (`#40201C`) |

Every dark hex avoids the `DARK_RESIDUE` banned list, and the residue scan now
covers `src/index.css` alongside `.ts/.tsx`.

## What changed, by layer

### Console
- `frontend/tailwind.config.js`: the semantic palette re-points at `var(--tw-*)`.
- `frontend/src/index.css` (+132): light values in `:root`, dark in
  `[data-theme=dark]`, plus the class-by-class override sheet — the console uses
  literal arbitrary-value hex classes, so the flip remaps `.bg-[#FFFFFF]`,
  `.text-[#0E7A55]` and friends through CSS-escaped selectors. Brand *fills* stay
  (near-white text sits on them in either theme); green-as-*text* flips to
  `#62C9A0`. The focus ring `!important` was left untouched.
- `frontend/src/lib/theme.ts` (+80) and `theme.test.ts` (+83): the controller —
  default from `prefers-color-scheme`, persisted under `localStorage('teyrano_theme')`,
  applied as `documentElement` dataset + `dark` class before paint. Wired in
  `main.tsx`; toggle in `AppShell.tsx` sidebar and mobile drawer with
  `aria-label`/`aria-pressed`. `src/browse` stays light-only, documented as such.
- `frontend/src/components/views/LoginView.tsx`: the overscroll body colour was a
  hardcoded inline `#FFFFFF` that survived the flip and defeated the entire dark
  sheet on the sign-in page — it now paints `var(--tw-page)`. **No static gate saw
  this**, because an inline runtime style is invisible to a source-literal audit;
  the e2e computed-background assertion is what caught it (see below).

### Public
- `index.html`, `public/labs.html`, `public/map.html`, `public/founding50.html`,
  `public/404.html`: `[data-theme=dark]` variable blocks, a header toggle, a
  dynamic `meta[name=theme-color]` (`#191C1B` / `#FFFFFF`), and a pre-paint boot
  script so a dark choice never flashes white. The dead `prefers-color-scheme`
  block in labs.html was replaced, not decorated.
- Dual-use token traps solved on the way: `--ink` doubles as text (flip) and as a
  dark-band background (must stay) → separate `--band`; the mint `#5fe0a8` badge
  needs permanently-dark text (`#0a3d2c`, was 1.49:1 under axe); green-as-text
  needed `--gt` so green fills stayed.

### Gate and evidence
- `frontend/scripts/design_audit.py` (+80): parses the dark var block and override
  sheet into DARK_BG/DARK_FG maps and re-measures the rendered pairs in dark; scans
  `src/index.css` for retired hexes.
- Falsify-first, re-verified on `master` after merge (2026-10-29): `--tw-page` was
  set to a banned retired hex and `--tw-muted` to a near-surface value, and the
  audit went 0 → **392 findings**, naming `index.css:99 #0E1110` under
  DARK-SKIN TOKEN RESIDUE and real 1.06:1/1.19:1 pairs in AppShell and
  FamilyDecisionRoomView under "DARK CONTRAST BELOW AA (src/index.css override
  sheet)" - i.e. it measures the pairs through the sheet, not just the literals.
  Both values were reverted and the audit returned to 0 findings.
- `frontend/e2e/dark-mode.spec.ts` (+146): 5 tests — console follows
  `prefers-color-scheme`, saved-dark persists, toggle persists across reload,
  computed page background flips `rgb(255,255,255)` ⇄ `rgb(25,28,27)`, and axe
  serious/critical = 0 in dark at 1280 **and** 360 on the public pages.
- `frontend/design-evidence/p1-home-1280-dark.png` re-captured (2 MB).

## Honesty notes
- The e2e suite caught a real defect the static audit could not see (the LoginView
  inline white). Its lesson is recorded: runtime inline styles bypass
  source-literal gates entirely; anything that paints must be asserted in a browser.
- Playwright traps hit and fixed while building the suite: `reuseExistingServer`
  kept serving a stale `dist` (vite preview reads from disk, so a rebuild — not a
  restart — refreshes it), and an `addInitScript` that cleared the saved theme also
  fired on `page.reload()`, wiping the very value the persistence test asserted.
- `src/browse` is documented light-only; nothing claims dark coverage there.

## Gate table (run on the slice branch pre-merge, 2026-10-29)

| Gate | Result |
| --- | --- |
| design_audit | 0 findings |
| seo_audit | 0 failures (7 warnings, pre-existing) |
| eslint | 0 errors, 23 warnings (all pre-existing) |
| vitest | 78 passed (incl. `theme.test.ts`) |
| build (tsc + vite) | ok |
| e2e full suite | 84 passed, 2 skipped (incl. 5 dark-mode) |
| backend pytest | 356 passed |
| L3 deep review | 0 findings |

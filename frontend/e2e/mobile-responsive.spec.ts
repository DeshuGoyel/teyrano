import { expect, Page, test } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Phone-width layout gate.
 *
 * The overflow assertions elsewhere in this suite only cover the surfaces they were
 * written for (`/`, the buyer app, the catalogue). This one sweeps every shipped HTML
 * page - read from disk, so a new page cannot be forgotten the way `labs.html` was -
 * and holds each to the width the build contract demands (360px) in both skins.
 *
 * Why a browser and not a static audit: the defect this caught was measured, not read.
 * `labs.html` stuck 45px of unreachable blank past the right edge on every route (its
 * header was one unbreakable row) and 101px on the landing route (the long hero CTA is
 * `white-space:nowrap` by design). No literal in the source says "45"; only layout does.
 */
const WIDTH = 360;
const HEIGHT = 740;

/** Every public HTML that ships: the three root pages plus `public/`. Resolved from
 *  this file, not from the working directory, because Playwright runs the specs from
 *  wherever the config was invoked. */
const FRONTEND_ROOT = resolve(fileURLToPath(import.meta.url), '../..');

function shippedPages(): string[] {
  const root = readdirSync(FRONTEND_ROOT)
    .filter((f) => f.endsWith('.html'))
    .map((f) => `/${f}`);
  const pub = readdirSync(resolve(FRONTEND_ROOT, 'public'))
    .filter((f) => f.endsWith('.html'))
    .map((f) => `/${f}`);
  return [...new Set([...root, ...pub])];
}

/** The routes a phone visitor actually lands on inside the labs preview build. */
const LABS_ROUTES = ['/labs.html', '/labs.html#/search?mode=buy', '/labs.html#/sell', '/labs.html#/map', '/labs.html#/journey', '/labs.html#/pro'];

/** `src/browse` is documented light-only, so the dark assertions skip it rather than
 *  claiming a skin it never promised. Everything else that ships is held to both. */
const DARK_CAPABLE = (path: string) => path !== '/browse.html' && path !== '/pitch.html';

/** The contract is `overflow === 0`: the page itself must not be draggable sideways,
 *  because content past the right edge is unreachable without a gesture nothing in the
 *  design tells you to try. `offenders` is diagnostics, not a second assertion: an
 *  element that runs past the edge inside a clipped box (a gallery slide, an off-canvas
 *  panel) is a layout choice and cannot move the page, so it is not reported. */
async function sidewaysScroll(page: Page) {
  return page.evaluate(() => {
    const docW = document.documentElement.clientWidth;
    const overflow = document.documentElement.scrollWidth - docW;
    const offenders: string[] = [];
    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.right <= docW + 1) continue;
      let a: Element | null = el.parentElement;
      let clipped = false;
      while (a) {
        const ox = getComputedStyle(a).overflowX;
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') { clipped = true; break; }
        if (getComputedStyle(a).position === 'fixed') { clipped = true; break; }
        a = a.parentElement;
      }
      if (clipped) continue;
      const cls = (el.className || '').toString().trim().split(/\s+/).slice(0, 2).join('.');
      offenders.push(`${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} → ${Math.round(r.right)}px`);
      if (offenders.length >= 3) break;
    }
    return { overflow, offenders };
  });
}

async function savedTheme(page: Page, theme: 'light' | 'dark') {
  // First hop opens the origin so localStorage is writable, then the boot script reads
  // the saved value before paint - the same path a returning visitor takes.
  await page.goto('/labs.html', { waitUntil: 'commit' }).catch(() => {});
  await page.evaluate((t) => localStorage.setItem('teyrano_theme', t), theme);
}

test.describe.configure({ mode: 'serial' });

test.describe('every shipped page declares a real viewport', () => {
  for (const path of shippedPages()) {
    test(`${path} opts into device width`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const content = await page.locator('meta[name="viewport"]').getAttribute('content');
      // Without this the browser reports a 980px canvas and every other mobile number
      // in this file would be measuring a shrunk desktop, not a phone.
      expect(content, `${path} viewport meta`).toContain('width=device-width');
    });
  }
});

test.describe('public pages at 360px, both skins', () => {
  test.use({ viewport: { width: WIDTH, height: HEIGHT } });

  for (const theme of ['light', 'dark'] as const) {
    for (const path of shippedPages()) {
      test(`${path} does not scroll sideways in ${theme}`, async ({ page }) => {
        await savedTheme(page, theme);
        await page.goto(path, { waitUntil: 'networkidle' });
        if (theme === 'dark' && DARK_CAPABLE(path)) {
          await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        }
        const m = await sidewaysScroll(page);
        // Sideways scroll on a phone is the one layout failure a screenshot cannot show,
        // so the failure message names the element that runs past the edge, not the pixel.
        expect(m.overflow, `${path} in ${theme}: ${m.offenders.join(', ') || 'page draggable sideways'}`)
          .toBe(0);
      });
    }
  }
});

test.describe('labs preview routes at 360px', () => {
  test.use({ viewport: { width: WIDTH, height: HEIGHT } });

  for (const route of LABS_ROUTES) {
    test(`${route} fits the viewport`, async ({ page }) => {
      await savedTheme(page, 'light');
      await page.goto(route, { waitUntil: 'networkidle' });
      const m = await sidewaysScroll(page);
      expect(m.overflow, `${route}: ${m.offenders.join(', ') || 'page draggable sideways'}`).toBe(0);
    });
  }

  test('the primary nav is reachable, not switched off', async ({ page }) => {
    // Above the old breakpoint `.mainnav` was `display:none` with no replacement, so a
    // phone visitor could not get to Buy / Rent / Sell / World map from a results page at
    // all. It is now a rail that scrolls inside itself - which is only true if each
    // destination can be brought into view and clicked.
    await page.goto('/labs.html#/search?mode=buy', { waitUntil: 'networkidle' });
    const rail = page.locator('.mainnav');
    await expect(rail).toBeVisible();

    for (const label of ['Buy', 'Rent', 'Sell', 'World map']) {
      const link = rail.getByRole('link', { name: label, exact: true });
      await expect(link, `${label} is in the nav`).toBeAttached();
      await link.scrollIntoViewIfNeeded();
      const box = await link.boundingBox();
      expect(box, `${label} has a box`).not.toBeNull();
      expect(box!.x + box!.width, `${label} reaches inside the viewport`).toBeLessThanOrEqual(WIDTH + 1);
    }

    await rail.getByRole('link', { name: 'Sell', exact: true }).click();
    await expect(page).toHaveURL(/#\/sell/);
  });

  test('the sticky filter bar sits below the header it is stuck to', async ({ page }) => {
    // `--hdrh` is the one number `.hdr`'s height and `.fbar`'s `top` share. Written twice
    // it drifts the moment the phone header grows its second row, and the filter bar
    // slides under the chrome. This asserts the relationship, not the pixels.
    await page.goto('/labs.html#/search?mode=buy', { waitUntil: 'networkidle' });
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const hdr = document.querySelector('.hdr');
          const fbar = document.querySelector('.fbar');
          if (!hdr || !fbar) return -999;
          return fbar.getBoundingClientRect().top - hdr.getBoundingClientRect().bottom;
        }),
        { message: 'the filter bar is stuck underneath the header' },
      )
      .toBeGreaterThanOrEqual(-1);
  });

  test('the long hero CTA wraps instead of running off the screen', async ({ page }) => {
    await page.goto('/labs.html', { waitUntil: 'networkidle' });
    const cta = page.getByRole('button', { name: /I'm flexible/ });
    await expect(cta).toBeVisible();
    const box = await cta.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(WIDTH + 1);
  });
});

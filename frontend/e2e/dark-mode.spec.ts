import { AxeBuilder } from '@axe-core/playwright';
import { expect, Route, test } from '@playwright/test';

/**
 * Slice 3 (R2) - dark mode, proven in the built artifact rather than asserted in prose.
 *
 * Two surfaces own the two halves of the claim:
 *   - the console (/app.html) flips purely from the boot controller: it honours
 *     prefers-color-scheme when nothing is saved, and a saved choice beats the device and
 *     survives a reload with no white flash. There is no per-view toggle reachable without
 *     signing in, so the boot path is what the built bundle can honestly prove here - it is
 *     the same code the sidebar toggle calls (src/lib/theme.ts).
 *   - the public homepage (/) carries a real header toggle (#themeBtn) that anyone can click
 *     without an account, so it is where the flip-and-persist cycle is exercised end to end.
 *
 * "Computed page background flips" is the mechanical proof the sheet actually applied: light
 * resolves to #FFFFFF, dark to #191C1B. The axe pass runs in dark at the two target widths so
 * a dark-only contrast regression cannot ship. The API is stubbed to an empty ledger - the
 * theme and the static chrome are independent of the data, which is why they can be measured
 * on a catalogue-free page.
 */

const LIGHT_BG = 'rgb(255, 255, 255)'; // #FFFFFF
const DARK_BG = 'rgb(25, 28, 27)'; // #191C1B
const STORAGE_KEY = 'teyrano_theme';

async function stubFeeds(page: import('@playwright/test').Page) {
  const json = (route: Route, body: unknown) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  const stamp = '2026-10-31T10:00:00+00:00';
  await page.route('**/api/v1/markets/catalogue', (r: Route) => json(r, {
    snapshot_at: stamp, demo: false, note: 'Ledger read.',
    totals: { active_listings: 0, cities: 0 }, markets: [],
  }));
  await page.route('**/api/v1/markets/map', (r: Route) => json(r, {
    snapshot_at: stamp, demo: false, tiles_url: '', attribution: '', note: '',
    totals: { active_listings: 0, cities: 0 }, markets: [], unplaced: [],
  }));
  await page.route('**/api/v1/fx/latest', (r: Route) => json(r, {
    base: 'USD', usd_per_unit: { USD: 1 }, source: 'static', as_of: stamp, note: 'Reference table.',
  }));
}

async function seriousViolations(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length }));
}

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const channels = color.match(/[\d.]+/g)?.slice(0, 3).map(Number);
    if (!channels || channels.length !== 3) throw new Error(`Unexpected CSS color: ${color}`);
    const linear = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
  };
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter! + 0.05) / (darker! + 0.05);
}

const clearTheme = () => {
  try { localStorage.removeItem('teyrano_theme'); } catch { /* ignore */ }
};

test.describe('console dark boot @1280px', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('follows prefers-color-scheme when nothing is saved', async ({ page }) => {
    await page.addInitScript(`(${clearTheme.toString()})()`);

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/app.html');
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', DARK_BG);

    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/app.html');
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('body')).toHaveCSS('background-color', LIGHT_BG);
  });

  test('a saved dark theme beats the device and persists across reload', async ({ page }) => {
    await page.addInitScript(`(function(){try{localStorage.setItem('${STORAGE_KEY}','dark');}catch(e){}})()`);
    // The device prefers light; only the saved value may win.
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/app.html');
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', DARK_BG);

    await page.reload();
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', DARK_BG);
  });
});

function documentLocator(page: import('@playwright/test').Page) {
  return page.locator('html');
}

test.describe('public homepage dark toggle', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('the header toggle flips the skin and persists across reload', async ({ page }) => {
    await stubFeeds(page);
    // A fresh context has no saved theme, so boot falls back to the (light) device.
    // No init script here: it would also fire on the reload and erase the value we
    // are about to assert survives it.
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');

    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('body')).toHaveCSS('background-color', LIGHT_BG);

    await page.locator('#themeBtn').click();
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', DARK_BG);
    const saved = await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY);
    expect(saved).toBe('dark');

    // Reload: boot must read the saved value, not the device.
    await page.reload();
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', DARK_BG);

    // Toggle back to light and confirm it writes through.
    await page.locator('#themeBtn').click();
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('body')).toHaveCSS('background-color', LIGHT_BG);
    expect(await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)).toBe('light');
  });

  test('map attribution links are underlined and AA-contrasting in both themes', async ({ page }) => {
    await stubFeeds(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'light');

    // Exercise the Leaflet attribution selector without making this check depend on the CDN.
    await page.locator('#map').evaluate((map) => {
      const attribution = document.createElement('div');
      attribution.id = 'attribution-regression-fixture';
      attribution.className = 'leaflet-control-attribution';
      attribution.innerHTML = '<a href="https://leafletjs.com">Leaflet</a> | map credits';
      map.append(attribution);
    });

    const readStyle = () => page.locator('#attribution-regression-fixture').evaluate((element) => {
      const link = element.querySelector('a');
      if (!link) throw new Error('Attribution link fixture is missing');
      return {
        foreground: getComputedStyle(link).color,
        background: getComputedStyle(element).backgroundColor,
        decoration: getComputedStyle(link).textDecorationLine,
      };
    });
    const assertAccessible = async () => {
      const style = await readStyle();
      expect(style.background).toMatch(/^rgb\(/);
      expect(style.decoration.split(/\s+/)).toContain('underline');
      expect(contrastRatio(style.foreground, style.background)).toBeGreaterThanOrEqual(4.5);
    };

    await assertAccessible();
    await page.locator('#themeBtn').click();
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');
    await assertAccessible();
  });

  test('clears axe in dark', async ({ page }) => {
    await stubFeeds(page);
    await page.addInitScript(`(function(){try{localStorage.setItem('${STORAGE_KEY}','dark');}catch(e){}})()`);
    await page.goto('/');
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');
    expect(await seriousViolations(page)).toEqual([]);
  });
});

test.describe('public homepage dark @360px', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('clears axe in dark and does not scroll sideways', async ({ page }) => {
    await stubFeeds(page);
    await page.addInitScript(`(function(){try{localStorage.setItem('${STORAGE_KEY}','dark');}catch(e){}})()`);
    await page.goto('/');
    await expect(documentLocator(page)).toHaveAttribute('data-theme', 'dark');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(await seriousViolations(page)).toEqual([]);
  });
});

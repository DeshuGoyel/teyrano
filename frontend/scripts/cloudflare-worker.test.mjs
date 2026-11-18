// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import worker from '../worker/index.js';

afterEach(() => vi.unstubAllGlobals());
describe('explicit Cloudflare Workers deployment', () => {
  it('ships only redirect status codes accepted by Cloudflare', () => {
    const rules = fs.readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
    for (const line of rules.split('\n')) {
      const rule = line.trim();
      if (!rule || rule.startsWith('#')) continue;
      const fields = rule.split(/\s+/);
      expect([200, 301, 302, 303, 307, 308]).toContain(Number(fields[2] || 302));
    }
    expect(fs.existsSync(new URL('../public/404.html', import.meta.url))).toBe(true);
  });
  it('pins an explicit entry/assets and keeps API paths worker-first', () => {
    const config = JSON.parse(fs.readFileSync(new URL('../wrangler.worker.jsonc', import.meta.url), 'utf8'));
    expect(config.main).toBe('worker/index.js');
    expect(config.assets.binding).toBe('ASSETS');
    expect(config.assets.html_handling).toBe('none');
    expect(config.assets.not_found_handling).toBe('404-page');
    expect(config.assets.run_worker_first).toEqual(expect.arrayContaining(['/api', '/api/*', '/']));
  });
  it.each([['/', '/index.html'], ['/buy/mumbai/', '/buy/mumbai/index.html'], ['/app.html', '/app.html']])('serves MPA asset %s as %s', async (path, expected) => {
    const fetch = vi.fn().mockResolvedValue(new Response('actual file'));
    const response = await worker.fetch(new Request('https://front.workers.dev' + path), { ASSETS: { fetch } });
    expect(new URL(fetch.mock.calls[0][0].url).pathname).toBe(expected);
    expect(await response.text()).toBe('actual file');
  });
  it('preserves missing-asset 404 instead of inventing a homepage', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('Not found', { status: 404 }));
    const response = await worker.fetch(new Request('https://front.workers.dev/typo.html'), { ASSETS: { fetch } });
    expect(response.status).toBe(404); expect(await response.text()).toBe('Not found');
  });
  it('routes API to backend even if a same-path static asset could exist', async () => {
    const assets = vi.fn();
    const upstream = vi.fn().mockResolvedValue(Response.json({ items: [], empty_reason: 'no_authorized_listings' }));
    vi.stubGlobal('fetch', upstream);
    const response = await worker.fetch(new Request('https://front.workers.dev/api/listings?city=Mumbai'), {
      API_ORIGIN: 'https://teyrano.onrender.com', ASSETS: { fetch: assets },
    });
    expect(assets).not.toHaveBeenCalled();
    expect(upstream.mock.calls[0][0]).toBe('https://teyrano.onrender.com/api/listings?city=Mumbai');
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await response.json()).items).toEqual([]);
  });
  it('fails unavailable backend honestly and without asset fallback', async () => {
    const assets = vi.fn();
    const response = await worker.fetch(new Request('https://front.workers.dev/api/listings'), { ASSETS: { fetch: assets } });
    expect(response.status).toBe(503); expect(assets).not.toHaveBeenCalled();
  });
  it('keeps directory redirect on current frontend', async () => {
    const response = await worker.fetch(new Request('https://front.workers.dev/buy?city=Delhi'), { ASSETS: { fetch: vi.fn() } });
    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('https://front.workers.dev/buy/?city=Delhi');
  });
});

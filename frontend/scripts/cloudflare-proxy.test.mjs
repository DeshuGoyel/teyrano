// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../functions/api/[[path]].js';

afterEach(() => vi.unstubAllGlobals());
const origin = 'https://teyrano-api.onrender.com';
const invoke = (request, ...origins) => onRequest({ request, env: { API_ORIGIN: origins.length ? origins[0] : origin } });

describe('Cloudflare API boundary', () => {
  it.each([undefined, '', 'http://api.example.com', 'https://user:secret@api.example.com',
    'https://api.example.com/path', 'https://api.example.com?key=secret', 'https://api.example.com#secret',
    'https://localhost', 'https://127.0.0.1', 'https://[::1]', 'https://front.pages.dev'])('refuses unsafe/unconfigured upstream %s', async (value) => {
    const network = vi.fn(); vi.stubGlobal('fetch', network);
    const response = await invoke(new Request('https://front.pages.dev/api/listings'), value);
    expect(response.status).toBe(503); expect(network).not.toHaveBeenCalled();
  });

  it('preserves API path/query and never routes static pages upstream', async () => {
    const network = vi.fn().mockResolvedValue(Response.json({ items: [], empty_reason: 'no_authorized_listings' }));
    vi.stubGlobal('fetch', network);
    const response = await invoke(new Request('https://front.pages.dev/api/listings?city=Mumbai&page=2'));
    expect(network.mock.calls[0][0]).toBe(origin + '/api/listings?city=Mumbai&page=2');
    expect(await response.json()).toMatchObject({ items: [], empty_reason: 'no_authorized_listings' });
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect((await invoke(new Request('https://front.pages.dev/app.html'))).status).toBe(404);
    expect(network).toHaveBeenCalledTimes(1);
  });

  it('forwards identity and multipart bytes but strips spoofed forwarding headers', async () => {
    const network = vi.fn().mockResolvedValue(Response.json({ id: 'uploaded' }, { status: 201 }));
    vi.stubGlobal('fetch', network);
    const data = new FormData(); data.append('file', new Blob(['private synthetic data']), 'sample.txt');
    const response = await invoke(new Request('https://front.pages.dev/api/v1/workspaces/w/documents/upload', {
      method: 'POST', body: data, headers: { Authorization: 'Bearer test-only', 'X-Workspace-Id': 'w',
        'X-Forwarded-For': 'spoofed', 'X-Forwarded-Host': 'spoofed', Forwarded: 'spoofed' },
    }));
    const [url, options] = network.mock.calls[0];
    expect(response.status).toBe(201);
    expect(options.headers.get('authorization')).toBe('Bearer test-only');
    expect(options.headers.get('x-workspace-id')).toBe('w');
    expect(options.headers.get('x-forwarded-for')).toBeNull();
    expect(options.headers.get('forwarded')).toBeNull();
    expect(options.headers.get('x-forwarded-host')).toBe('front.pages.dev');
    const forwarded = new Request(url, { ...options, duplex: 'half' });
    expect((await forwarded.formData()).get('file').name).toBe('sample.txt');
    expect(options.redirect).toBe('manual');
  });

  it('returns upstream denial and cookies without caching private responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not authorized', {
      status: 403, headers: { 'Set-Cookie': 'state=test; Secure; HttpOnly', 'Cache-Control': 'public, max-age=3600' },
    })));
    const response = await invoke(new Request('https://front.pages.dev/api/v1/admin/usage'));
    expect(response.status).toBe(403); expect(await response.text()).toBe('not authorized');
    expect(response.headers.get('set-cookie')).toContain('HttpOnly');
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it.each(['/api/v1/properties/', 'https://teyrano-api.onrender.com/api/v1/properties/'])('rewrites same-backend redirect %s', async (location) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 307, headers: { Location: location } })));
    const response = await invoke(new Request('https://front.pages.dev/api/v1/properties'));
    expect(response.headers.get('location')).toBe('https://front.pages.dev/api/v1/properties/');
  });

  it('does not follow an external OAuth redirect with the user bearer', async () => {
    const network = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { Location: 'https://accounts.google.com/test' } }));
    vi.stubGlobal('fetch', network);
    const response = await invoke(new Request('https://front.pages.dev/api/v1/auth/google/start'));
    expect(response.headers.get('location')).toBe('https://accounts.google.com/test');
    expect(network).toHaveBeenCalledTimes(1); expect(network.mock.calls[0][1].redirect).toBe('manual');
  });

  it('fails honestly without backend/network error secrets or demo fallback', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('private-token provider error')));
    const response = await invoke(new Request('https://front.pages.dev/api/listings'));
    expect(response.status).toBe(502); expect(await response.text()).not.toContain('private-token');
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
/**
 * Two honesty-critical decisions live in apiClient and are decided at module
 * load, so they cannot be caught by typecheck or by reading a component:
 *
 * 1. The API base is relative by default. A hardcoded `localhost` or deployment
 *    host in a shipped bundle is the same bug in reverse - it only works on the
 *    machine that built it.
 * 2. Mock data is opt-in. If the flag drifted to "on", every failed call would be
 *    masked by fixtures and the product would look healthy while nothing worked.
 */
const ORIGIN = 'https://app.teyrano.test';

async function loadClient(env: { apiUrl?: string; useMock?: string } = {}) {
  vi.resetModules();
  vi.unstubAllEnvs();
  if (env.apiUrl !== undefined) vi.stubEnv('VITE_API_URL', env.apiUrl);
  if (env.useMock !== undefined) vi.stubEnv('VITE_USE_MOCK', env.useMock);
  return import('./apiClient');
}

/** Minimal fetch double; records every call so tests can assert the real URL. */
interface RecordedCall {
  url: string;
  method: string;
  body?: BodyInit | null;
  headers: Record<string, string>;
}

function stubFetch(handler: (call: RecordedCall) => unknown) {
  const calls: RecordedCall[] = [];
  const fetchMock = vi.fn(async (input: unknown, initArg: unknown = {}) => {
    const init = (initArg ?? {}) as RequestInit;
    const call: RecordedCall = {
      url: String(input),
      method: init.method ?? 'GET',
      body: init.body,
      headers: (init.headers ?? {}) as Record<string, string>,
    };
    calls.push(call);
    return handler(call);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, calls };
}

/** The single request a test expected to make, or a loud failure. */
function onlyCall(calls: RecordedCall[]): RecordedCall {
  const call = calls[0];
  if (!call) throw new Error('no request was made');
  return call;
}

const json = (body: unknown, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
  blob: async () => new Blob([JSON.stringify(body)]),
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
  localStorage.clear();
});

describe('API base URL', () => {
  it('resolves a relative default against the page it is served from', async () => {
    const { API_BASE_URL } = await loadClient({ apiUrl: '' });

    expect(API_BASE_URL).toBe(`${ORIGIN}/api/v1`);
  });

  it('uses an absolute override as given', async () => {
    const { API_BASE_URL } = await loadClient({ apiUrl: 'https://api.teyrano.io/api/v1' });

    expect(API_BASE_URL).toBe('https://api.teyrano.io/api/v1');
  });
});

describe('mock flag', () => {
  it('is off unless it is explicitly switched on', async () => {
    expect((await loadClient({ useMock: '' })).IS_MOCK).toBe(false);
    expect((await loadClient({ useMock: 'false' })).IS_MOCK).toBe(false);
  });

  it('only accepts the exact value "true"', async () => {
    expect((await loadClient({ useMock: 'true' })).IS_MOCK).toBe(true);
    expect((await loadClient({ useMock: '1' })).IS_MOCK).toBe(false);
  });
});

describe('public listing search', () => {
  it('serializes discovery filters and pagination for the server', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ results: [], total: 0, page: 3, page_size: 20, has_more: false }));

    await api.getListings({
      search: 'Dubai Creek', city: 'Dubai', bedrooms: 2,
      sort_by: 'newest', page: 3, page_size: 20,
    });

    const url = new URL(onlyCall(calls).url, ORIGIN);
    expect(url.pathname).toBe('/api/v1/listings/');
    expect(url.searchParams.get('search')).toBe('Dubai Creek');
    expect(url.searchParams.get('city')).toBe('Dubai');
    expect(url.searchParams.get('bedrooms')).toBe('2');
    expect(url.searchParams.get('sort_by')).toBe('newest');
    expect(url.searchParams.get('page')).toBe('3');
    expect(url.searchParams.get('page_size')).toBe('20');
  });
});

describe('privacy self-service (S21)', () => {
  it('posts the export request to the API with the session bearer token', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ id: 'job-1' }, 201));
    api.setToken('tok-123');

    await api.createExport();

    expect(calls).toHaveLength(1);
    const call = onlyCall(calls);
    expect(call.url).toBe('/api/v1/privacy/exports');
    expect(call.method).toBe('POST');
    expect(call.headers.Authorization).toBe('Bearer tok-123');
  });

  it('sends the deletion acknowledgement exactly as the member set it', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ id: 'req-1' }, 201));

    await api.requestDeletion('hunter2hunter2', true, 'closing my account');

    const body = JSON.parse(String(onlyCall(calls).body));
    expect(body).toEqual({
      password: 'hunter2hunter2',
      acknowledge: true,
      reason: 'closing my account',
    });
    expect(onlyCall(calls).url).toBe('/api/v1/privacy/deletion');
  });

  it('omits an empty reason instead of sending a blank string', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ id: 'req-1' }, 201));

    await api.requestDeletion('hunter2hunter2', true, '');

    expect(JSON.parse(String(onlyCall(calls).body)).reason).toBeUndefined();
  });

  it('propagates the API error in demo mode - privacy calls are never mocked', async () => {
    // The whole point of leaving mockOnly off these methods: with fixtures on,
    // a broken erasure route would still render a success message.
    const { api, IS_MOCK } = await loadClient({ useMock: 'true' });
    expect(IS_MOCK).toBe(true);
    stubFetch(() => json({ detail: 'Account deletion is disabled in this deployment' }, 403));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(api.requestDeletion('hunter2hunter2', true)).rejects.toThrow(
      'Account deletion is disabled in this deployment',
    );

    spy.mockRestore();
  });

  it('surfaces the server reason when a download has expired, and downloads nothing', async () => {
    const { api } = await loadClient();
    stubFetch(() => json({ detail: 'This export is past its retention window' }, 410));
    const createUrl = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL: createUrl });

    await expect(api.downloadExport('job-1', 'teyrano-account-export.json')).rejects.toThrow(
      'This export is past its retention window',
    );

    expect(createUrl).not.toHaveBeenCalled();
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('hands a live export to the browser and revokes the object URL', async () => {
    const { api } = await loadClient();
    api.setToken('tok-123');
    stubFetch(() => json({ rows: 1 }));
    const revoke = vi.fn();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:teyrano/export'),
      revokeObjectURL: revoke,
    });
    // jsdom has no download handling - a real click makes it raise
    // "Not implemented: navigation". The contract under test is that the file is
    // fetched and the object URL is released, not how the browser saves it.
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await api.downloadExport('job-1', 'teyrano-account-export-job-1.json');

    expect(revoke).toHaveBeenCalledWith('blob:teyrano/export');
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });
});

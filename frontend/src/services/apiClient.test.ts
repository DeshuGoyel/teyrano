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

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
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

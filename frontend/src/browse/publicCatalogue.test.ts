import { describe, expect, it } from 'vitest';
import { parseRetryAfter } from './publicCatalogue';

describe('Retry-After parsing', () => {
  const now = Date.parse('Sat, 14 Nov 2026 12:00:00 GMT');

  it('does not invent a delay when the server omits or malforms the header', () => {
    expect(parseRetryAfter(null, now)).toBeNull();
    expect(parseRetryAfter('', now)).toBeNull();
    expect(parseRetryAfter('not-a-time', now)).toBeNull();
    expect(parseRetryAfter('1.5', now)).toBeNull();
  });

  it('parses server-supplied delay-seconds', () => {
    expect(parseRetryAfter('2', now)).toBe(2_000);
    expect(parseRetryAfter('0', now)).toBe(0);
  });

  it('parses HTTP dates as a remaining delay and does not wait for dates in the past', () => {
    expect(parseRetryAfter('Sat, 14 Nov 2026 12:00:02 GMT', now)).toBe(2_000);
    expect(parseRetryAfter('Sat, 14 Nov 2026 11:59:59 GMT', now)).toBe(0);
  });
});

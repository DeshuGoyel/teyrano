import { describe, expect, it } from 'vitest';
import { errorMessage } from './errors';
/**
 * errorMessage is the single funnel every console view now uses to turn a caught
 * `unknown` into text a member can read. It ships in ~20 files, so a silent
 * regression here would not break one screen - it would quietly blank or corrupt
 * the error banner on every fetch that fails. These cases pin the narrowing
 * contract, and the one place it deliberately differs from the old
 * `err?.message || 'x'` it replaced.
 */
describe('errorMessage', () => {
  it('surfaces the message of a real Error, which is all apiClient ever throws', () => {
    // request() rejects non-ok responses with `new Error(detail)` and rethrows
    // fetch's TypeError on a network drop, so this is the live path.
    expect(errorMessage(new Error('Stamp duty calculation failed'), 'fallback')).toBe(
      'Stamp duty calculation failed',
    );
  });

  it('recognises an Error subclass, not just an exact Error instance', () => {
    class ApiError extends Error {}
    expect(errorMessage(new ApiError('Rate limited'), 'fallback')).toBe('Rate limited');
  });

  it('falls back when the Error message is blank, instead of rendering nothing', () => {
    // An Error with an empty (or whitespace-only) message is "truthy" but useless
    // on screen; the trim guard is what keeps the banner from going blank.
    expect(errorMessage(new Error(''), 'Sign-in failed.')).toBe('Sign-in failed.');
    expect(errorMessage(new Error('   '), 'Sign-in failed.')).toBe('Sign-in failed.');
  });

  it('returns a thrown bare string, which the old err?.message silently dropped', () => {
    // Not every rejection is an Error - a caller can throw a string. `err?.message`
    // was undefined there and hid the actual reason behind the fallback.
    expect(errorMessage('The session expired', 'fallback')).toBe('The session expired');
  });

  it('falls back for a whitespace-only string', () => {
    expect(errorMessage('   ', 'Could not load the catalogue.')).toBe('Could not load the catalogue.');
  });

  it('does not trust a plain object that merely has a message field', () => {
    // The one honest behaviour change from the old pattern: `err?.message` would
    // have printed an arbitrary object's `message`. errorMessage narrows on a real
    // Error/string, so an unexpected shape yields the caller's safe fallback
    // instead of leaking whatever a rejection body happened to carry.
    expect(errorMessage({ message: 'Raw upstream detail', status: 500 }, 'fallback')).toBe('fallback');
  });

  it('falls back for non-Error, non-string values', () => {
    for (const value of [null, undefined, 42, {}, [], true]) {
      expect(errorMessage(value, 'Something broke.')).toBe('Something broke.');
    }
  });

  it('has a generic default when the caller gives no fallback', () => {
    // Views pass a fallback, but the helper must still never return undefined -
    // the previous code could render "undefined" when both message and fallback
    // were absent.
    expect(errorMessage(new Error(''))).toBe('Something went wrong.');
    expect(errorMessage({ oops: true })).toBe('Something went wrong.');
  });
});

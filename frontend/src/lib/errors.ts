/**
 * Turns an unknown caught value into a message a user can read.
 *
 * `catch (err)` hands us `unknown`, so the old `err?.message || 'fallback'` no
 * longer type-checks - and it was also lying, because a thrown value is not
 * always an Error (an interceptor can reject with a bare string or a response
 * body). This narrows honestly: an Error with text yields that text, anything
 * else yields the caller's fallback. Keeping it in one place means a fetch that
 * failed never renders "undefined" in the UI.
 */
export function errorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }
  if (typeof err === 'string' && err.trim()) {
    return err;
  }
  return fallback;
}

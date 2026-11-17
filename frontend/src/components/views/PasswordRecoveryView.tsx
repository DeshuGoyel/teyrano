import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../../services/apiClient';
import { errorMessage } from '../../lib/errors';

export function recoveryToken(): string | null {
  const fragment = window.location.hash;
  const query = fragment.includes('?') ? fragment.slice(fragment.indexOf('?') + 1) : '';
  return new URLSearchParams(query).get('token') ?? new URLSearchParams(window.location.search).get('token');
}

export function PasswordRecoveryView({ initialToken, onBack }: { initialToken: string | null; onBack: () => void }) {
  const [token] = useState(initialToken);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!token) return;
    // Keep bearer reset material out of history, storage and subsequent URLs.
    const query = new URLSearchParams(window.location.search);
    query.delete('token');
    window.history.replaceState(null, '', `${window.location.pathname}${query.size ? `?${query}` : ''}#/reset-password`);
  }, [token]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(null); setMessage('');
    if (token && password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    try {
      const result = token ? await api.resetPassword(token, password) : await api.forgotPassword(email.trim());
      setMessage(result.message);
      if (token) { setDone(true); setPassword(''); setConfirm(''); }
    } catch (cause) { setError(errorMessage(cause, 'Recovery could not be completed. Try again.')); }
    finally { setBusy(false); }
  };
  const field = 'w-full min-h-11 rounded-xl border border-line-strong bg-white p-3 text-ink focus-visible:ring-2 focus-visible:ring-brand';
  return <main className="min-h-screen bg-background flex items-center justify-center p-4">
    <section className="w-full max-w-md rounded-2xl border border-line bg-white p-6 space-y-4" aria-labelledby="recovery-title">
      <h1 id="recovery-title" className="text-2xl font-bold text-ink">{token ? 'Set a new password' : 'Recover your account'}</h1>
      <p className="text-sm text-ink-2">{token ? 'Use a strong password with upper/lowercase letters and a number.'
        : 'Enter your account email. The response does not reveal whether an account exists or guarantee email delivery.'}</p>
      {!done && <form className="space-y-4" onSubmit={submit}>
        {token ? <>
          <label className="block text-sm text-ink-2">New password<input className={field} type="password" autoComplete="new-password"
            required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          <label className="block text-sm text-ink-2">Confirm new password<input className={field} type="password" autoComplete="new-password"
            required minLength={8} maxLength={128} value={confirm} onChange={(event) => setConfirm(event.target.value)} /></label>
        </> : <label className="block text-sm text-ink-2">Account email<input className={field} type="email" autoComplete="email"
          required value={email} onChange={(event) => setEmail(event.target.value)} /></label>}
        <button type="submit" disabled={busy} className="min-h-11 w-full rounded-xl bg-brand p-3 font-bold text-white focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50">
          {busy ? 'Please wait…' : token ? 'Change password' : 'Request reset instructions'}
        </button>
      </form>}
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
      {message && <p role="status" className="text-sm text-ink-2">{message}</p>}
      <button type="button" disabled={busy} onClick={onBack} className="min-h-11 text-sm text-brand-hover underline focus-visible:ring-2 focus-visible:ring-brand">Back to sign in</button>
    </section>
  </main>;
}

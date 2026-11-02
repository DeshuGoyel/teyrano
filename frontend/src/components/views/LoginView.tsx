import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Building2, ShieldCheck, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IS_MOCK } from '../../services/apiClient';
import { TeyranoMark } from '../brand/TeyranoMark';
import { errorMessage } from '../../lib/errors';

/**
 * Real authentication gate, styled in Teyrano's own design language — the
 * same warm paper surface, deep-green brand and Instrument Serif headline the
 * public site uses. There is no seeded demo identity: the app stays signed out
 * until the backend issues a token, and failures are shown verbatim.
 */

const PAPER = '#F6F5F2';

const PROMISES: { icon: React.ComponentType<{ className?: string }>; title: string; body: string }[] = [
  {
    icon: ShieldCheck,
    title: 'A verification ledger, not a badge',
    body: 'Each of the seven checks is a stored event with who recorded it, when, and the source they looked at — registry and court feeds are not connected yet, so an unchecked home says so.',
  },
  {
    icon: Building2,
    title: 'One passport per home',
    body: 'Photos, documents, verification events and the all-in cost estimate sit in a single workspace-scoped record with a checksum for every upload.',
  },
  {
    icon: Wallet,
    title: 'Non-custodial by design',
    body: 'The escrow ledger refuses release while any condition is unmet. Teyrano holds no funds, and no payment or escrow partner account is connected yet.',
  },
];

export const LoginView: React.FC = () => {
  const { login, register } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // The console entry paints a dark document; the sign-in screen is paper.
  // Paint the document too so overscroll never flashes the dark console.
  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = PAPER;
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(email.trim(), name.trim(), password);
      }
    } catch (err) {
      setError(errorMessage(err, mode === 'login' ? 'Sign-in failed.' : 'Could not create the account.'));
    } finally {
      setLoading(false);
    }
  };

  const fieldClass =
    'w-full px-3.5 py-3 rounded-xl bg-white border border-[#D4D0C7] text-sm text-[#15171A] placeholder:text-[#5F646D] focus:border-[#0F5C48] focus:ring-2 focus:ring-[#0F5C48]/15 transition';
  const labelClass = 'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5F646D]';

  return (
    <div className="min-h-screen w-full bg-[#F6F5F2] font-sans text-[#15171A]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6 sm:px-8">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <a href="/" className="flex items-center space-x-3">
            <TeyranoMark size={34} />
            <span className="text-lg font-extrabold tracking-[-0.03em]">
              Teyrano
              <span className="ml-2 rounded-md bg-[#E3F0EB] px-1.5 py-0.5 align-middle text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#0B4738]">
                Workspace
              </span>
            </span>
          </a>
          <a
            href="/"
            className="text-xs font-semibold text-[#3D4148] underline-offset-4 hover:text-[#0F5C48] hover:underline"
          >
            Back to teyrano.com
          </a>
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          {/* Promise column */}
          <section className="space-y-7">
            <div className="inline-flex items-center space-x-2 rounded-full border border-[#D4D0C7] bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#0B4738]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0F5C48]" />
              <span>The signed-in side of Teyrano</span>
            </div>

            <h1 className="font-display text-[2.6rem] leading-[1.05] tracking-[-0.01em] text-[#15171A] sm:text-5xl">
              Buy a home anywhere.
              <br />
              <span className="text-[#0F5C48]">Know everything</span> before you pay.
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-[#3D4148]">
              This console keeps the paperwork, the checks and the deal in one place. Your listings,
              leads and escrow records are scoped to the workspace you belong to.
            </p>

            <ul className="space-y-3">
              {PROMISES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start space-x-3">
                  <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#E3F0EB] text-[#0B4738]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[13px] font-bold text-[#15171A]">{title}</span>
                    <span className="block text-[12.5px] leading-relaxed text-[#5F646D]">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Form column */}
          <section className="rounded-2xl border border-[#E6E3DC] bg-white p-6 shadow-[0_18px_50px_rgba(20,22,26,0.10)] sm:p-8">
            <h2 className="font-display text-3xl leading-none text-[#15171A]">
              {mode === 'login' ? 'Sign in' : 'Create your account'}
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[#5F646D]">
              {mode === 'login'
                ? 'Use the email your workspace invited.'
                : 'Asking only for what the workspace needs to scope your access.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="flex items-start space-x-2 rounded-xl border border-[#B4362B]/25 bg-[#FBE8E5] p-3 text-[12.5px] text-[#8E2A21]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label htmlFor="login-name" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="login-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Mercer"
                    className={fieldClass}
                  />
                </div>
              )}

              <div>
                <label htmlFor="login-email" className={labelClass}>
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="login-password" className={labelClass}>
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={fieldClass}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center space-x-2 rounded-xl bg-[#0F5C48] py-3 text-sm font-bold text-white transition hover:bg-[#0B4738] disabled:opacity-60"
              >
                <span>
                  {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
                </span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError(null);
                }}
                className="w-full pt-1 text-[12px] font-semibold text-[#3D4148] underline-offset-4 hover:text-[#0F5C48] hover:underline"
              >
                {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
              </button>
            </form>

            <p className="mt-5 border-t border-[#E6E3DC] pt-4 text-[11px] leading-relaxed text-[#5F646D]">
              Access is enforced server-side; this screen only obtains a session token. Passwords are
              hashed and sessions expire.
            </p>

            {/* Demo mode falls back to a fixture session when the API does not answer, which
                reads exactly like an authentication bypass unless the screen says so. */}
            {IS_MOCK && (
              <p className="mt-2 rounded-xl border border-[#EBD3A8] bg-[#FCF2E2] p-3 text-[11px] leading-relaxed text-[#8A5200]">
                Demo mode: if this form cannot reach the API, a local fixture session is used instead and any email and
                password will get in. Nothing here authenticates or authorises you.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

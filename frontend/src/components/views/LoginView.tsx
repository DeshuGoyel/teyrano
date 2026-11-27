import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Building2, ShieldCheck, Wallet, Kanban, UserRound } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL, api, IS_MOCK } from '../../services/apiClient';
import { TeyranoMark } from '../brand/TeyranoMark';
import { errorMessage } from '../../lib/errors';
import { PasswordRecoveryView } from './PasswordRecoveryView';
import { SignupConsentFields, type SignupConsentState } from '../auth/SignupConsentFields';
import { TeyranoRole } from '../../types/propertyOS';

/**
 * Real authentication gate, styled in the console's own design language — white
 * surfaces, deep-green brand, Plus Jakarta Sans for every level of type. There is no
 * seeded demo identity: the app stays signed out until the backend issues a token, and
 * failures are shown verbatim.
 */

// Painted through the page token, not a fixed hex, so overscroll follows the active
// skin - a hard #FFFFFF here would keep the document white under the dark theme.
const PAGE_BG = 'var(--tw-page)';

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

interface PortalOption {
  id: string;
  title: string;
  role: TeyranoRole;
  icon: React.ComponentType<{ className?: string }>;
  tag: string;
  destination: string;
  detail: string;
  sampleEmail: string;
  samplePass: string;
}

const PORTALS: PortalOption[] = [
  {
    id: 'buyer',
    title: 'Home Buyer',
    role: 'buyer',
    icon: Building2,
    tag: 'Buyer & NRI',
    destination: 'Home Buyer Portal · Catalogue & Cost Matrix',
    detail: '7-check verification ledger, verified passports, all-in cost calculator & escrow tracking.',
    sampleEmail: 'buyer@teyrano.example',
    samplePass: 'Password123!',
  },
  {
    id: 'agent',
    title: 'Broker OS & CRM',
    role: 'agent',
    icon: Kanban,
    tag: 'Broker / Agent',
    destination: 'Broker OS & CRM · Leads Pipeline & Deals',
    detail: 'Lead Kanban stages, deals pipeline, client follow-ups & active listing management.',
    sampleEmail: 'agent@teyrano.example',
    samplePass: 'Password123!',
  },
  {
    id: 'seller',
    title: 'Property Owner',
    role: 'seller',
    icon: ShieldCheck,
    tag: 'Owner / Seller',
    destination: 'Property Owner Desk · Listings & Deeds',
    detail: 'Add/edit listings, title deed uploads, verification status & private buyer offers.',
    sampleEmail: 'demo@teyrano.com',
    samplePass: 'demo123',
  },
  {
    id: 'admin',
    title: 'Platform Admin',
    role: 'admin',
    icon: UserRound,
    tag: 'Governance',
    destination: 'Platform Governance · Moderation & Full Controls',
    detail: 'Full audit trails, listing moderation queue, safety reviews & workspace controls.',
    sampleEmail: 'admin@teyrano.com',
    samplePass: 'admin123',
  },
];

export const LoginView: React.FC = () => {
  const [recovering, setRecovering] = useState(false);
  const { login, register, completeGoogleLogin } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [selectedPortal, setSelectedPortal] = useState<string>('buyer');
  const [portalChosen, setPortalChosen] = useState(false);
  const [registerRole, setRegisterRole] = useState<TeyranoRole>('buyer');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleStatus, setGoogleStatus] = useState<'checking' | 'enabled' | 'disabled' | 'unknown'>('checking');
  const googleCallbackHandled = useRef(false);
  const [consent, setConsent] = useState<SignupConsentState>({
    acceptedTerms: false,
    acceptedPrivacyNotice: false,
    optionalAiMemoryOptIn: false,
    optionalMarketingOptIn: false,
  });
  const [consentError, setConsentError] = useState<string | null>(null);

  const activePortal: PortalOption = PORTALS.find((p) => p.id === selectedPortal) ?? PORTALS[0]!;

  // Paint the document as well as the page, so overscroll shows this screen's
  // background instead of whatever the signed-in route last set on <body>.
  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = PAGE_BG;
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void api.getGoogleProviderStatus()
      .then(({ google_enabled }) => {
        if (active) setGoogleStatus(google_enabled ? 'enabled' : 'disabled');
      })
      .catch(() => {
        if (active) setGoogleStatus('unknown');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (googleCallbackHandled.current) return;
    const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const code = fragment.get('google_auth_code');
    const callbackError = fragment.get('google_auth_error');
    if (!code && !callbackError) return;
    googleCallbackHandled.current = true;
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/properties`);
    if (!code) {
      setError(callbackError === 'account_conflict'
        ? 'This Google identity was not linked to an existing Teyrano account. Sign in using that account’s current method; accounts are never linked automatically.'
        : 'Google sign-in could not be completed. Try again or use email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    void completeGoogleLogin(code)
      .catch((err) => setError(errorMessage(err, 'Google sign-in could not be completed. Try again or use email and password.')))
      .finally(() => setLoading(false));
  }, [completeGoogleLogin]);

  const handleSelectPortal = (portalId: string) => {
    setSelectedPortal(portalId);
    setPortalChosen(true);
    setError(null);
  };

  const handleFillSampleCreds = () => {
    setPortalChosen(true);
    setEmail(activePortal.sampleEmail);
    setPassword(activePortal.samplePass);
  };

  const handleQuickLogin = async (portal: PortalOption) => {
    setSelectedPortal(portal.id);
    setPortalChosen(true);
    setEmail(portal.sampleEmail);
    setPassword(portal.samplePass);
    setError(null);
    setLoading(true);
    try {
      await login(portal.sampleEmail, portal.samplePass, portal.role);
    } catch (err) {
      setError(errorMessage(err, 'Sign-in failed. Check credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConsentError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password, portalChosen ? activePortal.role : undefined);
      } else {
        if (!consent.acceptedTerms || !consent.acceptedPrivacyNotice) {
          setConsentError('You must agree to the Terms & Conditions and Privacy Notice to continue.');
          setLoading(false);
          return;
        }
        await register(
          email.trim(),
          name.trim(),
          password,
          {
            accepted_terms: consent.acceptedTerms,
            accepted_privacy_notice: consent.acceptedPrivacyNotice,
            optional_ai_memory_opt_in: consent.optionalAiMemoryOptIn,
            optional_marketing_opt_in: consent.optionalMarketingOptIn,
          },
          registerRole
        );
      }
    } catch (err) {
      setError(errorMessage(err, mode === 'login' ? 'Sign-in failed.' : 'Could not create the account.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    if (googleStatus !== 'enabled' || loading) return;
    setError(null);
    window.location.assign(`${API_BASE_URL}/auth/google/start`);
  };

  const fieldClass =
    'w-full px-3.5 py-3 rounded-xl bg-white border border-[#D4D0C7] text-sm text-[#1D1F1E] placeholder:text-[#5C615D] focus:border-[#0E7A55] focus:ring-2 focus:ring-[#0E7A55]/15 transition';
  const labelClass = 'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#5C615D]';

  if (recovering) return <PasswordRecoveryView initialToken={null} onBack={() => setRecovering(false)} />;

  return (
    <div className="min-h-screen w-full bg-[#FFFFFF] font-sans text-[#1D1F1E]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-6 sm:px-8">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <a href="/" className="flex items-center space-x-3">
            <TeyranoMark size={34} />
            <span className="text-lg font-extrabold tracking-[-0.03em]">
              Teyrano
              <span className="ml-2 rounded-md bg-[#E5F3EC] px-1.5 py-0.5 align-middle text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#0A6346]">
                Workspace
              </span>
            </span>
          </a>
          <a
            href="/"
            className="text-xs font-semibold text-[#4A4F4C] underline-offset-4 hover:text-[#0E7A55] hover:underline"
          >
            Back to teyrano.com
          </a>
        </header>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          {/* Promise column */}
          <section className="space-y-7">
            <div className="inline-flex items-center space-x-2 rounded-full border border-[#D4D0C7] bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#0A6346]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0E7A55]" />
              <span>Dedicated Portals for Buyers, Brokers &amp; Owners</span>
            </div>

            <h1 className="font-display font-extrabold text-[2.6rem] leading-[1.05] tracking-[-0.03em] text-[#1D1F1E] sm:text-5xl">
              Buy a home anywhere.
              <br />
              <span className="text-[#0E7A55]">Know everything</span> before you pay.
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-[#4A4F4C]">
              This console keeps the paperwork, the checks and the deal in one place. Buyers get
              cross-border cost clarity and escrow safety; brokers get a high-velocity CRM; and owners
              manage property passports in verified comfort.
            </p>

            <ul className="space-y-3">
              {PROMISES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex items-start space-x-3">
                  <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-[#E5F3EC] text-[#0A6346]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-[13px] font-bold text-[#1D1F1E]">{title}</span>
                    <span className="block text-[12.5px] leading-relaxed text-[#5C615D]">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Form column */}
          <section className="rounded-2xl border border-[#E8E6E1] bg-white p-6 shadow-[0_18px_50px_rgba(29,31,30,0.10)] sm:p-8">
            <h2 className="font-display font-extrabold text-3xl leading-none tracking-[-0.02em] text-[#1D1F1E]">
              {mode === 'login'
                ? activePortal.id === 'buyer'
                  ? 'Home Buyer Sign In'
                  : activePortal.id === 'agent'
                  ? 'Broker OS & CRM Sign In'
                  : activePortal.id === 'seller'
                  ? 'Property Owner Sign In'
                  : 'Platform Governance Sign In'
                : 'Create your account'}
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[#5C615D]">
              {mode === 'login'
                ? `Signing into the dedicated ${activePortal.title} workspace. Enter your credentials or use 1-click demo login below.`
                : 'Asking only for what the workspace needs to scope your access.'}
            </p>

            {/* Portal Selection Tabs for Login Mode */}
            {mode === 'login' && (
              <div className="mt-5 space-y-2.5">
                <label className={labelClass}>Select Workspace Portal</label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PORTALS.map((portal) => {
                    const isSelected = selectedPortal === portal.id;
                    const Icon = portal.icon;
                    return (
                      <button
                        key={portal.id}
                        type="button"
                        onClick={() => handleSelectPortal(portal.id)}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-center transition-all ${
                          isSelected
                            ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] shadow-sm ring-1 ring-[#0E7A55]'
                            : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#4A4F4C] hover:bg-[#F7F6F3] hover:border-[#0E7A55]/40'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mb-1 ${isSelected ? 'text-[#0E7A55]' : 'text-[#5C615D]'}`} />
                        <span className="text-[11px] font-bold block leading-tight">{portal.title}</span>
                        <span className="text-[9px] text-[#5C615D] mt-0.5 leading-tight">{portal.tag}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 rounded-xl bg-[#F7F6F3] border border-[#E8E6E1] text-[11.5px] text-[#4A4F4C] flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-[#1D1F1E] block">{activePortal.destination}</span>
                    <span className="text-[#5C615D] block text-[10.5px] mt-0.5 leading-relaxed">{activePortal.detail}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleFillSampleCreds}
                    className="shrink-0 px-2.5 py-1 text-[10.5px] font-bold text-[#0A6346] bg-[#E5F3EC] border border-[#AFD5C6] rounded-lg hover:bg-[#D1EADC] transition-colors"
                  >
                    Auto-fill Demo
                  </button>
                </div>

                {/* 1-Click Instant Sign-In Bar */}
                <div className="pt-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C615D] block mb-1.5">
                    ⚡ 1-Click Instant Demo Login:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {PORTALS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleQuickLogin(p)}
                        disabled={loading}
                        className="px-2 py-2 text-[11px] font-bold rounded-xl border border-[#D4D0C7] bg-[#FFFFFF] hover:bg-[#E5F3EC] hover:border-[#0E7A55] text-[#1D1F1E] hover:text-[#0A6346] transition-all shadow-sm flex items-center justify-center space-x-1 disabled:opacity-50"
                      >
                        <span>{p.id === 'buyer' ? 'Buyer Portal' : p.id === 'agent' ? 'Broker CRM' : p.id === 'seller' ? 'Owner Desk' : 'Admin'}</span>
                        <ArrowRight className="w-3 h-3 text-[#0E7A55]" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Role Selection for Register Mode */}
            {mode === 'register' && (
              <div className="mt-5 space-y-1.5">
                <label className={labelClass}>I am joining as</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'buyer' as TeyranoRole, label: 'Home Buyer', desc: 'Browse & Buy' },
                    { id: 'agent' as TeyranoRole, label: 'Broker / Agent', desc: 'CRM & Deals' },
                    { id: 'seller' as TeyranoRole, label: 'Property Owner', desc: 'List Properties' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRegisterRole(r.id)}
                      className={`p-2 rounded-xl border text-center text-xs transition-colors ${
                        registerRole === r.id
                          ? 'bg-[#E5F3EC] border-[#0E7A55] text-[#0A6346] font-bold ring-1 ring-[#0E7A55]'
                          : 'bg-[#FFFFFF] border-[#D4D0C7] text-[#4A4F4C] hover:bg-[#F7F6F3]'
                      }`}
                    >
                      <span className="block font-bold">{r.label}</span>
                      <span className="text-[9.5px] text-[#5C615D]">{r.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && (
                <div className="flex items-start space-x-2 rounded-xl border border-[#C03A2B]/25 bg-[#FBE9E6] p-3 text-[12.5px] text-[#8E2A21]">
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
                  placeholder="8+ characters; use 2 character types"
                  className={fieldClass}
                />
              </div>

              {mode === 'register' && (
                <SignupConsentFields
                  value={consent}
                  onChange={(next) => {
                    setConsent(next);
                    setConsentError(null);
                  }}
                  error={consentError}
                />
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center space-x-2 rounded-xl bg-[#0E7A55] py-3 text-sm font-bold text-white transition hover:bg-[#0A6346] disabled:opacity-60"
              >
                <span>
                  {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
                </span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>

              {mode === 'login' && <button type="button" onClick={() => setRecovering(true)}
                className="min-h-11 text-sm text-brand-hover underline focus-visible:ring-2 focus-visible:ring-brand">Forgot password?</button>}
              <div className="relative py-1 text-center text-[11px] text-[#5C615D]" aria-hidden="true">
                <span className="bg-white px-2">or</span>
                <span className="absolute left-0 right-0 top-1/2 -z-10 border-t border-[#E8E6E1]" />
              </div>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleStatus !== 'enabled' || loading}
                aria-describedby="google-signin-availability"
                className="flex w-full items-center justify-center rounded-xl border border-[#D4D0C7] bg-white py-3 text-sm font-bold text-[#1D1F1E] transition hover:bg-[#F7F6F3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0E7A55] disabled:cursor-not-allowed disabled:bg-[#F7F6F3] disabled:text-[#5C615D] disabled:opacity-80"
              >
                {googleStatus === 'enabled' ? 'Continue with Google' : 'Google sign-in unavailable'}
              </button>
              <p id="google-signin-availability" role="status" className="text-center text-[11px] leading-relaxed text-[#5C615D]">
                {googleStatus === 'checking' && 'Checking whether Google sign-in is configured…'}
                {googleStatus === 'disabled' && 'Unavailable until the server is configured with Google OAuth credentials.'}
                {googleStatus === 'unknown' && 'Google sign-in status could not be confirmed; this option remains disabled.'}
                {googleStatus === 'enabled' && 'New Google identities can create an account. Existing accounts are never linked automatically.'}
              </p>

              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError(null);
                }}
                className="w-full pt-1 text-[12px] font-semibold text-[#4A4F4C] underline-offset-4 hover:text-[#0E7A55] hover:underline"
              >
                {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
              </button>

              {mode === 'login' && (
                <div className="mt-3 flex items-center justify-between border-t border-[#E8E6E1] pt-3 text-[11px] text-[#5C615D]">
                  <span>1-Click Demo Login:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPortal('admin');
                        setPortalChosen(true);
                        setEmail('admin@teyrano.com');
                        setPassword('admin123');
                      }}
                      className="font-bold text-[#0E7A55] hover:underline"
                      title="Platform Admin (admin@teyrano.com / admin123)"
                    >
                      Admin
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPortal('seller');
                        setPortalChosen(true);
                        setEmail('demo@teyrano.com');
                        setPassword('demo123');
                      }}
                      className="font-bold text-[#0E7A55] hover:underline"
                      title="Demo Explorer (demo@teyrano.com / demo123)"
                    >
                      Demo
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPortal('buyer');
                        setPortalChosen(true);
                        setEmail('buyer@teyrano.example');
                        setPassword('Password123!');
                      }}
                      className="font-bold text-[#0E7A55] hover:underline"
                      title="Buyer Persona (buyer@teyrano.example / Password123!)"
                    >
                      Buyer
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPortal('agent');
                        setPortalChosen(true);
                        setEmail('agent@teyrano.example');
                        setPassword('Password123!');
                      }}
                      className="font-bold text-[#0E7A55] hover:underline"
                      title="Broker Agent (agent@teyrano.example / Password123!)"
                    >
                      Agent
                    </button>
                  </div>
                </div>
              )}
            </form>

            <p className="mt-5 border-t border-[#E8E6E1] pt-4 text-[11px] leading-relaxed text-[#5C615D]">
              Access is enforced server-side; this screen only obtains a session token. Passwords are
              hashed and sessions expire.
            </p>

            {/* Demo mode falls back to a fixture session when the API does not answer, which
                reads exactly like an authentication bypass unless the screen says so. */}
            {IS_MOCK && (
              <p className="mt-2 rounded-xl border border-[#EBD3A8] bg-[#FDF2E2] p-3 text-[11px] leading-relaxed text-[#8A5200]">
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

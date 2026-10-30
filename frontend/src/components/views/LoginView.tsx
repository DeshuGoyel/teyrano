import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

/**
 * Real authentication gate. There is no seeded demo identity: the app stays
 * signed out until the backend issues a token, and failures are shown to the
 * user verbatim instead of being masked.
 */
export const LoginView: React.FC = () => {
  const { login, register } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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
    } catch (err: any) {
      setError(err?.message || (mode === 'login' ? 'Sign-in failed.' : 'Could not create the account.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0B0F17] flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">AURELIA Property OS</h1>
          <p className="text-xs text-slate-400">
            {mode === 'login' ? 'Sign in to your workspace.' : 'Create an account to get started.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#101623] border border-slate-800 rounded-2xl p-5 space-y-3 shadow-2xl"
        >
          {error && (
            <div className="flex items-start space-x-2 p-2.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="text-[11px] font-medium text-slate-300 block mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex Mercer"
                className="w-full px-3.5 py-2.5 bg-[#1A2234] border border-slate-800 rounded-xl text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          )}

          <div>
            <label className="text-[11px] font-medium text-slate-300 block mb-1">Email</label>
            <div className="flex items-center space-x-2 bg-[#1A2234] border border-slate-800 rounded-xl px-3.5">
              <Mail className="w-4 h-4 text-slate-500" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="flex-1 bg-transparent border-none py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-slate-300 block mb-1">Password</label>
            <div className="flex items-center space-x-2 bg-[#1A2234] border border-slate-800 rounded-xl px-3.5">
              <Lock className="w-4 h-4 text-slate-500" />
              <input
                type="password"
                required
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="flex-1 bg-transparent border-none py-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center space-x-2 shadow-md shadow-indigo-600/30"
          >
            {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            className="w-full text-[11px] text-slate-400 hover:text-indigo-300 pt-1"
          >
            {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
          </button>
        </form>

        <p className="text-[10px] text-slate-600 text-center">
          Access is enforced server-side; this screen only obtains a session token.
        </p>
      </div>
    </div>
  );
};

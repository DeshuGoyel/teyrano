// Buyer-app client state (src/browse). localStorage-backed lens (passport/currency/
// only-what-I-can-buy) so a refresh keeps the buyer's viewpoint; saved + compare are
// session-only. Nothing here talks to the backend. A tiny hash router mirrors the
// console's existing `#/` convention and needs no react-router dependency.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Currency, PassportCode, SampleListing } from './types';
import { FX } from './data/sample';
import { formatMoney } from './lib/money';

const LS_KEY = 'teyrano.buyer.v1';

interface Persisted {
  passport: PassportCode;
  currency: Currency;
  onlyBuyable: boolean;
}

const DEFAULTS: Persisted = { passport: 'IN', currency: 'INR', onlyBuyable: false };

function load(): Persisted {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Persisted>) };
  } catch {
    return DEFAULTS;
  }
}

interface BuyerState extends Persisted {
  saved: string[];
  compare: string[];
  setPassport: (p: PassportCode) => void;
  setCurrency: (c: Currency) => void;
  setOnlyBuyable: (b: boolean) => void;
  toggleSaved: (id: string) => void;
  toggleCompare: (id: string) => boolean; // returns false if the tray was full
  clearCompare: () => void;
  toast: (msg: string) => void;
  toastMsg: string | null;
}

const Ctx = createContext<BuyerState | null>(null);

export function BuyerProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(load, []);
  const [passport, setPassport] = useState<PassportCode>(initial.passport);
  const [currency, setCurrency] = useState<Currency>(initial.currency);
  const [onlyBuyable, setOnlyBuyable] = useState<boolean>(initial.onlyBuyable);
  const [saved, setSaved] = useState<string[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  // Persist only the lens, never the ephemeral saved/compare sets.
  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ passport, currency, onlyBuyable }));
    } catch {
      /* storage may be unavailable (private mode); the app still works in-memory */
    }
  }, [passport, currency, onlyBuyable]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  const toggleSaved = useCallback((id: string) => {
    setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }, []);

  const toggleCompare = useCallback((id: string): boolean => {
    let ok = true;
    setCompare((c) => {
      if (c.includes(id)) return c.filter((x) => x !== id);
      if (c.length >= 3) {
        ok = false;
        return c;
      }
      return [...c, id];
    });
    return ok;
  }, []);

  const clearCompare = useCallback(() => setCompare([]), []);

  const value: BuyerState = {
    passport, currency, onlyBuyable, saved, compare,
    setPassport, setCurrency, setOnlyBuyable, toggleSaved, toggleCompare, clearCompare,
    toast, toastMsg,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBuyer(): BuyerState {
  const c = useContext(Ctx);
  if (!c) throw new Error('useBuyer must be used inside BuyerProvider');
  return c;
}

// ---- cross-currency display helpers (pure, use the sample FX table) ----
/** Convert a `value` priced in `from` into the buyer's `to` currency via USD. */
export function convertMoney(value: number, from: Currency, to: Currency): number {
  if (from === to) return value;
  const inUsd = value * FX.toUsd[from];
  return inUsd / FX.toUsd[to];
}

/** The list price expressed in the buyer's chosen currency. */
export function listPriceIn(listing: SampleListing, to: Currency): number {
  return Math.round(convertMoney(listing.price, listing.currency, to));
}

/** Format a `value` priced in `from`, shown in the buyer's `to` currency. */
export function displayMoney(value: number, from: Currency, to: Currency, short = false): string {
  return formatMoney(to, convertMoney(value, from, to), short);
}

// ---- hash router ----
export interface Route {
  path: string; // e.g. "/home/dubai-marina"
  navigate: (to: string) => void;
}

function currentPath(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h === '' ? '/' : h;
}

export function useHashRoute(): Route {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onHash = () => setPath(currentPath());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const navigate = useCallback((to: string) => {
    window.location.hash = to.startsWith('/') ? to : `/${to}`;
  }, []);
  return { path, navigate };
}

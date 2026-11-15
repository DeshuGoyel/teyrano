// App chrome. The LensBar is the signature: it changes the whole app's point of view
// (passport + currency + "only homes I can buy") and persists via the store, so chips,
// prices and map pins all re-render from one switch (AC3).
import React from 'react';
import { useBuyer } from '../../browse/store';
import { PASSPORTS } from '../../browse/lib/eligibility';
import type { Currency, PassportCode } from '../../browse/types';

const CURS: { code: Currency; label: string }[] = [
  { code: 'INR', label: '₹ INR' },
  { code: 'AED', label: 'AED' },
  { code: 'GBP', label: '£ GBP' },
  { code: 'USD', label: '$ USD' },
];

const LOGO = (
  <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#0e7a55" />
    <path d="M7.5 12.8 Q16 7.2 24.5 12.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M13 25.5v-8.2a3 3 0 0 1 6 0v8.2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

export function Header({ navigate }: { navigate: (to: string) => void }) {
  const { passport, setPassport, currency, setCurrency, toast } = useBuyer();
  return (
    <header className="bheader">
      <div className="w">
        <a className="logo" href="#/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>
          {LOGO}teyrano
        </a>
        <nav className="nav" aria-label="Primary">
          <a href="#/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>Buy</a>
          <a href="#/search" onClick={(e) => { e.preventDefault(); navigate('/search'); }}>Search</a>
          <a href="#/costs" onClick={(e) => { e.preventDefault(); navigate('/costs'); }}>Costs</a>
          <a href="#/can-i-buy" onClick={(e) => { e.preventDefault(); navigate('/can-i-buy'); }}>Can I buy?</a>
          <a href="#/how-we-verify" onClick={(e) => { e.preventDefault(); navigate('/how-we-verify'); }}>How we verify</a>
        </nav>
        <div className="hr">
          <select
            className="sel"
            aria-label="Your passport"
            value={passport}
            onChange={(e) => setPassport(e.target.value as PassportCode)}
          >
            {PASSPORTS.map((p) => (<option key={p.code} value={p.code}>{p.label}</option>))}
          </select>
          <select
            className="sel cur"
            aria-label="Show prices in"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
          >
            {CURS.map((c) => (<option key={c.code} value={c.code}>{c.label}</option>))}
          </select>
          <button className="btn d sm" onClick={() => toast('Sign-in comes with the real app; this preview needs no account')}>
            Sign in
          </button>
        </div>
      </div>
      <LensBar />
    </header>
  );
}

export function LensBar() {
  const { passport, currency, onlyBuyable, setOnlyBuyable, toast } = useBuyer();
  const who = PASSPORTS.find((p) => p.code === passport)!;
  const cur = CURS.find((c) => c.code === currency)!;
  return (
    <div className="lens">
      <div className="w">
        <span>👁 Viewing as <b>{who.label}</b></span>
        <span>·</span>
        <span>Prices shown <b>all-in</b>, fees included, in <b>{cur.label}</b></span>
        <span className="sw" role="switch" aria-checked={onlyBuyable} tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOnlyBuyable(!onlyBuyable); } }}
          onClick={() => { setOnlyBuyable(!onlyBuyable); toast(onlyBuyable ? 'Showing all homes' : 'Hiding homes your passport can\'t buy'); }}
        >
          <span className={`tg${onlyBuyable ? ' on' : ''}`} />Only homes I can buy
        </span>
      </div>
    </div>
  );
}

export function MobileTabBar({ navigate }: { navigate: (to: string) => void }) {
  const go = (to: string) => (e: React.MouseEvent) => { e.preventDefault(); navigate(to); };
  return (
    <nav className="mobtab" aria-label="Mobile navigation">
      <a href="#/" onClick={go('/')}><span aria-hidden="true">⌕</span>Explore</a>
      <a href="#/search" onClick={go('/search')}><span aria-hidden="true">🗺</span>Map</a>
      <a href="#/costs" onClick={go('/costs')}><span aria-hidden="true">₹</span>Costs</a>
      <a href="#/can-i-buy" onClick={go('/can-i-buy')}><span aria-hidden="true">🛡</span>Can I buy</a>
      <a href="#/help" onClick={go('/help')}><span aria-hidden="true">?</span>Help</a>
    </nav>
  );
}

export function Footer({ navigate }: { navigate: (to: string) => void }) {
  const go = (to: string) => (e: React.MouseEvent) => { e.preventDefault(); navigate(to); };
  return (
    <footer className="bfooter">
      <div className="w">
        <div>
          <span className="logo">{LOGO}teyrano</span>
          <p style={{ marginTop: 10, maxWidth: 300 }}>Explore cross-border homes with clearer estimates and recorded check details.</p>
        </div>
        <div>
          <h4>Buy</h4>
          <a href="#/search" onClick={go('/search')}>Search homes</a>
          <a href="#/costs" onClick={go('/costs')}>Cost calculator</a>
          <a href="#/can-i-buy" onClick={go('/can-i-buy')}>Can I buy?</a>
        </div>
        <div>
          <h4>Teyrano</h4>
          <a href="#/how-we-verify" onClick={go('/how-we-verify')}>How we verify</a>
          <a href="#/about" onClick={go('/about')}>About</a>
          <a href="#/partners" onClick={go('/partners')}>Partners</a>
          <a href="#/press" onClick={go('/press')}>Press</a>
          <a href="#/contact" onClick={go('/contact')}>Contact</a>
        </div>
        <div>
          <h4>Legal</h4>
          <a href="#/legal" onClick={go('/legal')}>Terms &amp; privacy</a>
          <a href="#/help" onClick={go('/help')}>Help</a>
        </div>
      </div>
      <div className="fine">
        <span>Design preview. Listings, prices, fees and check results are sample data; photos are placeholders.</span>
        <span>Payments and escrow are not wired in this preview.</span>
      </div>
    </footer>
  );
}

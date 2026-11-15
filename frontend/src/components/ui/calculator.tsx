// The cost calculator (Home teaser + /costs). Builds a synthetic sample listing per
// city and feeds it through the same allInCost() the cards use, so the preview cannot
// drift into two different fee models. Everything is labelled an estimate.
import { useState } from 'react';
import type { SampleListing } from '../../browse/types';
import { allInCost } from '../../browse/lib/cost';
import { canBuy } from '../../browse/lib/eligibility';
import { FX } from '../../browse/data/sample';
import { useBuyer, displayMoney } from '../../browse/store';

const MODES = {
  dubai: { country: 'AE', currency: 'AED', min: 800000, max: 10000000 },
  mumbai: { country: 'IN', currency: 'INR', min: 8000000, max: 200000000 },
} as const;

function synthetic(city: keyof typeof MODES, price: number): SampleListing {
  const m = MODES[city];
  return {
    id: 'calc', slug: 'calc', title: 'Sample home', city, country: m.country, currency: m.currency,
    price, areaSqft: 1200, beds: 2, baths: 2, freehold: m.country === 'AE', goldenVisa: false,
    categories: [], photos: [], checks: [], lat: 0, lng: 0, isSample: true,
  };
}

export function Calculator({ showCityButtons = true }: { showCityButtons?: boolean }) {
  const { currency, passport } = useBuyer();
  const [city, setCity] = useState<keyof typeof MODES>('dubai');
  const [pct, setPct] = useState(35);
  const m = MODES[city];
  const price = Math.round((m.min + (pct / 100) * (m.max - m.min)) / 10000) * 10000;
  const home = synthetic(city, price);
  const b = allInCost(home, FX);
  const elig = canBuy(passport, home);

  return (
    <div className="cpanel">
      {showCityButtons && (
        <div className="pp" role="group" aria-label="Choose a market">
          <button className={city === 'dubai' ? 'on' : ''} onClick={() => setCity('dubai')}>Dubai</button>
          <button className={city === 'mumbai' ? 'on' : ''} onClick={() => setCity('mumbai')}>Mumbai</button>
        </div>
      )}
      <div className="pv">
        <span style={{ color: 'var(--b-muted)', fontWeight: 600 }}>Home price</span>
        <b>{displayMoney(price, m.currency, currency, true)}</b>
      </div>
      <input className="rng" type="range" min={0} max={100} value={pct} aria-label="Home price"
        onChange={(e) => setPct(Number(e.target.value))} />
      <div className="donut" style={{ marginTop: 20 }}>
        <div className="dn" style={{ background: donut(b, m.currency) }}>
          <div>
            <span>You pay</span>
            <b>{displayMoney(b.total, m.currency, currency, true)}</b>
            <span className="badge" style={{ position: 'static' }}>Estimate</span>
          </div>
        </div>
        <div className="leg">
          {[{ label: 'Home price', amount: b.listPrice }, ...b.lines].map((r) => (
            <div key={r.label}><span>{r.label}</span><b>{displayMoney(r.amount, m.currency, currency, true)}</b></div>
          ))}
        </div>
      </div>
      <p className="note">
        Sample estimate from a simplified rule set ({b.rulesVersion}; example data date {b.reviewedOn}), for this
        preview only. It is not a live registry figure or a licensed-counsel-reviewed rule. Confirm current
        charges with qualified local professionals before paying.
      </p>
      <div className={`elig ${elig.verdict === 'allowed' ? 'y' : elig.verdict === 'not-allowed' ? 'n' : 'm'}`}>
        {elig.verdict === 'allowed' ? '✓ ' : elig.verdict === 'not-allowed' ? '✗ ' : '⚠ '}
        {elig.rule}
      </div>
    </div>
  );
}

const DONUT = ['#0e7a55', '#f2a33a', '#5aa9e6', '#c86ad8', '#9aa39d'];
function donut(b: ReturnType<typeof allInCost>, _cur: string): string {
  const rows = [{ amount: b.listPrice }, ...b.lines];
  let acc = 0;
  const stops = rows.filter((r) => r.amount > 0).map((r, i) => {
    const a = (acc / b.total) * 100;
    acc += r.amount;
    return `${DONUT[i % DONUT.length]} ${a}% ${(acc / b.total) * 100}%`;
  });
  return `conic-gradient(${stops.join(',')})`;
}

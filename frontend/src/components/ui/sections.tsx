// Home + search content sections. Copy stays inside what the sample build can back:
// checks are illustrative, the map is an approximate pin layer (no live tiles), and the
// agent band is a stated design intent, not a sign-up-able program.
import { useState } from 'react';
import type { SampleListing } from '../../browse/types';
import { CITIES, CITY_CENTERS, LISTINGS } from '../../browse/data/sample';
import { canBuy } from '../../browse/lib/eligibility';
import { useBuyer, displayMoney } from '../../browse/store';
import { CheckRow } from './primitives';
import { proofSummary } from '../../browse/lib/checks';

const SEVEN = [
  'title', 'owner', 'dues', 'permit', 'agent', 'price', 'photos',
] as const;

export function TrustShowcase() {
  const example = LISTINGS.find((l) => l.id === 'dxb-1')!;
  return (
    <section className="trust">
      <div className="tphoto">
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#fff' }}>
          Sample home · illustrative
        </div>
        <div className="score" style={{ position: 'absolute', left: 20, bottom: 20, background: 'var(--b-ink)', color: '#fff', borderRadius: 18, padding: '14px 18px', display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ fontSize: 34, fontWeight: 800 }}>{proofSummary(example.checks).verifiedCount}/7</span>
          <span style={{ fontSize: 13, lineHeight: 1.35 }}>
            checks shown as verified<br />
            <span style={{ opacity: 0.72 }}>sample data — verification is not connected</span>
          </span>
        </div>
      </div>
      <div>
        <span className="kick2">The Teyrano check</span>
        <h2 className="big-h">Photos show the home. We show the paperwork behind it.</h2>
        <p className="lead">
          In the real product a home earns its badge only after 7 sourced checks, each showing
          its source and the date it was reviewed. In this preview those checks are illustrative
          samples so you can see the pattern — none of them is backed by a live record here.
        </p>
        <div className="clist">
          {SEVEN.map((key, i) => (
            <CheckRow key={key} check={example.checks[i] ?? { key, name: `Check ${i + 1}`, status: 'in-progress' }} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function MapPanel({ listings, onOpen }: { listings: SampleListing[]; onOpen: (id: string) => void }) {
  const { passport, currency } = useBuyer();
  const [hover, setHover] = useState<string | null>(null);
  if (listings.length === 0) return null;

  const lats = listings.map((l) => l.lat);
  const lngs = listings.map((l) => l.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const pos = (l: SampleListing) => ({
    left: `${((l.lng - minLng) / (maxLng - minLng || 1)) * 76 + 12}%`,
    top: `${((maxLat - l.lat) / (maxLat - minLat || 1)) * 66 + 17}%`,
  });

  return (
    <div className="split">
      {/* Focusable scroll region: the list scrolls independently, so it must be reachable
          by keyboard (axe scrollable-region-focusable). role=region takes its name from
          the author, so the rows' own text never conflicts with it. */}
      <div className="mlist" role="region" aria-label="Sample homes list" tabIndex={0}>
        {listings.map((h) => (
          <div key={h.id} className={`mrow${hover === h.id ? ' hl' : ''}`}
            onMouseEnter={() => setHover(h.id)} onMouseLeave={() => setHover(null)} onClick={() => onOpen(h.id)}>
            <div className={`ph t${(h.beds % 3) + 1}`} style={{ position: 'static', width: 150, height: 112, borderRadius: 11 }} aria-hidden="true" />
            <div>
              <b>{displayMoney(h.price, h.currency, currency, true)} <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--b-brand)' }}>ALL-IN</span></b>
              <div style={{ color: 'var(--b-muted)', fontSize: 13.5 }}>{h.title}</div>
              <div style={{ fontWeight: 600, marginTop: 4 }}>{h.beds} bed · {h.areaSqft.toLocaleString('en-US')} sq ft</div>
              <span className={`cb ${canBuy(passport, h).verdict === 'allowed' ? 'y' : 'n'}`} style={{ background: 'transparent', padding: 0 }}>{canBuy(passport, h).verdict}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="bmap" role="region" aria-label="Approximate locations of homes">
        {listings.map((h) => {
          const allowed = canBuy(passport, h).verdict !== 'not-allowed';
          const money = displayMoney(h.price, h.currency, currency, true);
          return (
            <button key={h.id} className={`pin${allowed ? '' : ' no'}${hover === h.id ? ' hl' : ''}`} style={pos(h)}
              aria-label={`${h.title}, ${h.beds} bed, ${money}`} onMouseEnter={() => setHover(h.id)} onMouseLeave={() => setHover(null)}
              onClick={() => onOpen(h.id)}>
              <i /><span>{money}</span>
            </button>
          );
        })}
        <span className="approx">Approximate locations only — not exact addresses</span>
      </div>
    </div>
  );
}

export function CityTiles({ onPick }: { onPick: (city: string) => void }) {
  return (
    <div className="cities">
      {CITIES.map((c, i) => (
        <div key={c.slug} className={`city${i === 0 ? ' big' : ''}`} role="button" tabIndex={0}
          onClick={() => onPick(c.slug)}
          onKeyDown={(e) => e.key === 'Enter' && onPick(c.slug)}>
          <div className="cx"><b>{c.name}</b><span>{c.blurb}</span></div>
        </div>
      ))}
      <div className="city" style={{ gridColumn: 'span 2' }}>
        <span className="soon">Coming 2027</span>
        <div className="cx"><b>London</b><span>Planned market — not open yet</span></div>
      </div>
    </div>
  );
}

export function Steps() {
  const items = [
    ['Shortlist sample homes', 'Every card shows its checks, the estimated all-in cost and whether your passport can buy it.'],
    ['Compare the true cost', 'Move the price slider and switch currency to see the estimate in your own money.'],
    ['Understand the paperwork', 'The seven-check pattern is shown as an illustration of how verification works.'],
  ];
  return (
    <div className="steps">
      {items.map(([title, body], i) => (
        <div className="st" key={title}>
          <div className="ph t1" style={{ position: 'static', borderRadius: 20, aspectRatio: '4/3' }} aria-hidden="true" />
          <span className="n">{i + 1}</span>
          <h3>{title}</h3>
          <p>{body}</p>
        </div>
      ))}
    </div>
  );
}

export function AgentBand() {
  return (
    <section className="band">
      <div className="tx">
        <span className="seat"><b>Concept</b> Founding agents · Mumbai · Bengaluru · Dubai</span>
        <h2 className="big-h">Agents: be the one buyers trust first.</h2>
        <p>This is a design preview. A founding-agent program is shown as a concept here; there is no live signup, listing import, or payment in this build.</p>
        <ul>
          <li>Founding badge concept on every listing</li>
          <li>Verified-first listing flow (illustrative)</li>
          <li>No payments or subscriptions are wired here</li>
        </ul>
        <span className="btn p" role="note" style={{ cursor: 'default' }}>Not sign-up-able in this preview</span>
      </div>
      <div className="ph t2" style={{ position: 'static', minHeight: 380 }} aria-hidden="true" />
    </section>
  );
}

// Re-export so pages can frame the map by city centroid without importing data directly.
export { CITY_CENTERS };

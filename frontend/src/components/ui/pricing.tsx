// Price surfaces. Both read the single allInCost() fn, and every figure carries an
// "Estimate" label + a versioned "verify before paying" note, because the fee rules are
// illustrative and no backend calculator exists. The escrow line is written as design
// intent, never as a live capability.
import type { Currency, SampleListing } from '../../browse/types';
import { allInCost } from '../../browse/lib/cost';
import { FX } from '../../browse/data/sample';
import { displayMoney } from '../../browse/store';

const DONUT = ['#0e7a55', '#f2a33a', '#5aa9e6', '#c86ad8', '#9aa39d'];

export function CostBreakdown({ listing, currency }: { listing: SampleListing; currency: Currency }) {
  const b = allInCost(listing, FX);
  const rows = [{ label: 'Home price', amount: b.listPrice }, ...b.lines];
  let acc = 0;
  const stops = rows
    .filter((r) => r.amount > 0)
    .map((r, i) => {
      const a = (acc / b.total) * 100;
      acc += r.amount;
      return `${DONUT[i % DONUT.length]} ${a}% ${(acc / b.total) * 100}%`;
    });
  return (
    <div className="donut">
      <div className="dn" style={{ background: `conic-gradient(${stops.join(',')})` }}>
        <div>
          <span>You pay</span>
          <b>{displayMoney(b.total, listing.currency, currency, true)}</b>
          <span className="badge" style={{ position: 'static' }}>Estimate</span>
        </div>
      </div>
      <div className="leg">
        {rows.map((r) => (
          <div key={r.label}>
            <span>{r.label}</span>
            <b>{displayMoney(r.amount, listing.currency, currency, true)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CostNote({ listing }: { listing: SampleListing }) {
  const b = allInCost(listing, FX);
  return (
    <p className="note">
      Estimate · rules {b.rulesVersion}, reviewed {b.reviewedOn}. Verify before paying.
    </p>
  );
}

// The escrow wording is deliberately "designed, not wired": there is no escrow backend,
// so nothing here may imply money is actually protected.
export function PriceBox({
  listing,
  currency,
  onSave,
  onVisit,
  saved,
}: {
  listing: SampleListing;
  currency: Currency;
  saved: boolean;
  onSave: () => void;
  onVisit: () => void;
}) {
  const b = allInCost(listing, FX);
  return (
    <div className="box" style={{ position: 'sticky', top: 90 }}>
      <div className="big">{displayMoney(b.total, listing.currency, currency)}</div>
      <div style={{ color: 'var(--b-muted)' }}>
        list price {displayMoney(listing.price, listing.currency, currency)}
      </div>
      <div style={{ margin: '14px 0 6px', fontSize: 14 }}>
        {b.lines.map((f) => (
          <div className="fee" key={f.key}>
            <span style={{ color: 'var(--b-ink-2)' }}>{f.label}</span>
            <b>{displayMoney(f.amount, listing.currency, currency, true)}</b>
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: 15 }}>
          <b>You pay ≈</b>
          <b style={{ color: 'var(--b-brand)' }}>{displayMoney(b.total, listing.currency, currency)}</b>
        </div>
      </div>
      <CostNote listing={listing} />
      <button className="btn p" style={{ width: '100%', marginTop: 12 }} onClick={onVisit}>
        Book a video visit (demo)
      </button>
      <button className="btn o" style={{ width: '100%', marginTop: 8 }} onClick={onSave}>
        {saved ? '♥ Saved' : '♡ Save'}
      </button>
      <p style={{ fontSize: 12.5, color: 'var(--b-muted)', marginTop: 12, textAlign: 'center' }}>
        This sample preview does not collect deposits or provide payments or escrow. Any future transaction flow
        needs a separately approved, licensed provider; Teyrano does not hold funds.
      </p>
    </div>
  );
}

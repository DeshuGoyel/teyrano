// Compare (signature): a bottom tray of up to 3 homes and a side-by-side all-in table.
// Cross-currency totals are converted through the sample FX table and the FX date is
// printed, so a mixed-city comparison cannot be read as a single-currency truth.
import React, { useState } from 'react';
import { LISTINGS, FX } from '../../browse/data/sample';
import { allInCost, govtFeesUsd } from '../../browse/lib/cost';
import { canBuy } from '../../browse/lib/eligibility';
import { useBuyer, convertMoney, displayMoney } from '../../browse/store';
import { Modal } from './overlay';

export function Compare({ onOpen }: { onOpen: (id: string) => void }) {
  const { compare, clearCompare, passport, currency } = useBuyer();
  const [open, setOpen] = useState(false);
  if (compare.length === 0) return null;
  const homes = compare.map((id) => LISTINGS.find((l) => l.id === id)).filter(Boolean) as typeof LISTINGS;

  const allInUsd = (id: string) => {
    const l = LISTINGS.find((x) => x.id === id)!;
    return allInCost(l, FX).total * FX.toUsd[l.currency];
  };
  const totals = homes.map((h) => allInCost(h, FX));
  const minTotal = Math.min(...totals.map((t) => t.total * FX.toUsd[t.currency]));
  // Best value = lowest all-in cost per sq ft (USD-normalised, so it is valid across
  // the mixed currencies on the tray). Only meaningful with 2+ homes.
  const perSqFtUsd = homes.map((h) => allInUsd(h.id) / h.areaSqft);
  const minPerSqFt = Math.min(...perSqFtUsd);

  return (
    <>
      <div className="tray" aria-live="polite">
        <div className="th">
          {homes.map((h) => (
            <div key={h.id} className={`ph t${(h.beds % 3) + 1}`} style={{ position: 'static', width: 42, height: 42, borderRadius: 10 }} aria-hidden="true" />
          ))}
        </div>
        <span style={{ fontWeight: 700, fontSize: 14 }}>{homes.length} of 3 · mixed cities</span>
        <button className="btn p sm" onClick={() => setOpen(true)}>Compare all-in</button>
        <button className="btn sm" style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }} onClick={() => { clearCompare(); setOpen(false); }}>Clear</button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} label="Compare homes side by side">
        <div style={{ padding: '24px 26px 8px' }}>
          <h3 style={{ fontSize: 24, letterSpacing: '-.03em' }}>Side by side, all-in</h3>
          <p style={{ color: 'var(--b-muted)' }}>
            Every fee included, in {currency}, for passport {passport}. Sample data · FX {FX.date}.
          </p>
        </div>
        <div style={{ overflowX: 'auto', padding: '0 12px 20px' }}>
          <table className="ctable">
            <tbody>
              <tr>
                <th />
                {homes.map((h) => (<td key={h.id}>{h.title}<div style={{ color: 'var(--b-muted)' }}>{h.city}</div></td>))}
              </tr>
              <CompareRow label="Can you buy?" cells={homes.map((h) => {
                const r = canBuy(passport, h);
                return <span className={`cb ${r.verdict === 'allowed' ? 'y' : r.verdict === 'not-allowed' ? 'n' : 'm'}`} style={{ margin: 0 }}>{r.verdict}</span>;
              })} />
              <CompareRow label="Checks (sample)" cells={homes.map((h) => <b key={h.id}>{h.checks.filter((c) => c.status === 'passed').length}/7</b>)} />
              <CompareRow label="List price" cells={homes.map((h) => <span key={h.id}>{displayMoney(h.price, h.currency, currency, true)}</span>)} />
              <CompareRow label="All-in cost" cells={homes.map((h, i) => (
                <b key={h.id}>{displayMoney(totals[i]!.total, h.currency, currency, true)}{totals[i]!.total * FX.toUsd[h.currency] === minTotal && homes.length > 1 ? <span className="best">Lowest</span> : null}</b>
              ))} />
              <CompareRow label="Govt. fees" cells={homes.map((h, i) => (
                <span key={h.id}>{displayMoney(convertMoney(govtFeesUsd(totals[i]!, FX), 'USD', currency), 'USD', currency, true)}</span>
              ))} />
              <CompareRow label="All-in per sq ft" cells={homes.map((h, i) => (
                <span key={h.id}>{displayMoney(convertMoney(perSqFtUsd[i]!, 'USD', currency), 'USD', currency)}/sq ft{perSqFtUsd[i] === minPerSqFt && homes.length > 1 ? <span className="best">Best value</span> : null}</span>
              ))} />
              <CompareRow label="Bedrooms" cells={homes.map((h) => <span key={h.id}>{h.beds} bed · {h.areaSqft.toLocaleString('en-US')} sq ft</span>)} />
              <CompareRow label="" cells={homes.map((h) => <button key={h.id} className="btn o sm" onClick={() => { setOpen(false); onOpen(h.id); }}>Open home</button>)} />
            </tbody>
          </table>
          <p className="note" style={{ padding: '0 14px' }}>
            Estimates from simplified sample rules and a sample FX rate ({FX.date}). Verify before paying.
          </p>
        </div>
      </Modal>
    </>
  );
}

function CompareRow({ label, cells }: { label: string; cells: React.ReactNode[] }) {
  return (
    <tr>
      <th>{label}</th>
      {cells.map((c, i) => (<td key={i}>{c}</td>))}
    </tr>
  );
}

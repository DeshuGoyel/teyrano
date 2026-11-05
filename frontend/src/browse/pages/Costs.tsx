// P04 Costs. A full-page cost explainer built on the SAME Calculator + allInCost the
// cards use, so the preview can never disagree with itself about what a home costs.
// Every number is an estimate from a simplified, versioned rule set; nothing is wired
// to a real calculator or authority.
import { Calculator } from '../../components/ui/calculator';
import { LISTINGS, FX } from '../data/sample';
import { allInCost } from '../lib/cost';
import { useBuyer, displayMoney } from '../store';

const MARKETS = [
  { country: 'AE', name: 'Dubai, UAE', note: 'DLD transfer, agency + VAT, trustee/admin (illustrative).' },
  { country: 'IN', name: 'Mumbai / Bengaluru, India', note: 'Stamp duty, registration, legal (illustrative).' },
] as const;

export function Costs() {
  const { currency } = useBuyer();
  return (
    <main className="w" style={{ paddingTop: 24 }}>
      <div className="sh">
        <div>
          <h1 style={{ fontSize: 30, letterSpacing: '-.03em', fontWeight: 800 }}>What it really costs</h1>
          <p>
            Sample estimates for {currency}. Move the price to see every purchase-side fee before the
            headline number — no surprises at signing. These are illustrative rules, not a quote.
          </p>
        </div>
      </div>

      <Calculator />

      <div className="sh"><div><h2>How a sample home prices out</h2><p>The list price plus the same fee lines the card and detail page show.</p></div></div>
      <table className="ctable" style={{ maxWidth: 760 }}>
        <tbody>
          <tr>
            <th aria-hidden="true" />
            <th>List price</th>
            <th>All-in (estimate)</th>
          </tr>
          {LISTINGS.slice(0, 5).map((l) => {
            const b = allInCost(l, FX);
            return (
              <tr key={l.id}>
                <th>{l.title}</th>
                <td>{displayMoney(l.price, l.currency, currency, true)}</td>
                <td><b>{displayMoney(b.total, l.currency, currency, true)}</b></td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="sh"><div><h2>The markets in this preview</h2></div></div>
      <div className="clist" style={{ maxWidth: 760 }}>
        {MARKETS.map((m) => {
          const sample = LISTINGS.find((l) => l.country === m.country)!;
          const b = allInCost(sample, FX);
          return (
            <div className="ci" key={m.country}>
              <span><b>{m.name}</b><br /><span style={{ color: 'var(--b-muted)' }}>{m.note}</span></span>
              <span style={{ textAlign: 'right' }}>
                rules {b.rulesVersion}<br />reviewed {b.reviewedOn}
              </span>
            </div>
          );
        })}
      </div>

      <p className="note" style={{ maxWidth: 760 }}>
        Estimate · simplified sample rules, FX {FX.date}. The real app uses lawyer-reviewed, versioned
        rules and live registry figures. Always verify before you pay. Not legal or tax advice.
      </p>
    </main>
  );
}

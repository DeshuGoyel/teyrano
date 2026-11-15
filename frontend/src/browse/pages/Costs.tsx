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
          <h1 style={{ fontSize: 30, letterSpacing: '-.03em', fontWeight: 800 }}>Estimate purchase costs</h1>
          <p>
            Explore sample fee lines for {currency}. Adjust the price to see how this simplified
            calculation changes. It is an illustration, not a complete quote.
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
              sample rules {b.rulesVersion}<br />example data date {b.reviewedOn}
              </span>
            </div>
          );
        })}
      </div>

      <p className="note" style={{ maxWidth: 760 }}>
        Estimate · simplified sample rules and sample FX table dated {FX.date}. No licensed-counsel
        review or live registry data is connected to this preview. Verify jurisdiction-specific charges
        with qualified local professionals; this is not legal or tax advice.
      </p>
    </main>
  );
}

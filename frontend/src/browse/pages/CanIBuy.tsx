// P05 Can I buy? The eligibility story on one page: pick a passport, see how the
// sample markets answer. The verdicts come from the documented heuristic in
// lib/eligibility.ts (TODO(S06/backend): replace with the real table - not wired),
// so the page always says so in plain words.
import { PASSPORTS, canBuy, type Verdict } from '../lib/eligibility';
import { LISTINGS, cityName } from '../data/sample';
import { useBuyer } from '../store';
import { EligibilityChip } from '../../components/ui/primitives';

// Group every sample home by the verdict the current passport gets, so a passport
// switch visibly re-buckets the whole page (the LensBar promise, proven on one screen).
export function CanIBuy() {
  const { passport, setPassport, toast } = useBuyer();
  const buckets: Record<string, { verdict: Verdict; homes: typeof LISTINGS }> = {};
  for (const l of LISTINGS) {
    const v = canBuy(passport, l).verdict;
    (buckets[v] ??= { verdict: v, homes: [] }).homes.push(l);
  }
  const order: Verdict[] = ['allowed', 'conditions', 'not-allowed'];

  return (
    <main className="w" style={{ paddingTop: 24 }}>
      <div className="sh">
        <div>
          <h1 style={{ fontSize: 30, letterSpacing: '-.03em', fontWeight: 800 }}>Can I buy this?</h1>
          <p>
            Passport rules change what you can own in each country. Pick yours and see how the
            sample homes answer — an illustration of the real feature, not legal advice.
          </p>
        </div>
      </div>

      <div className="pp" role="group" aria-label="Your passport" style={{ marginBottom: 18 }}>
        {PASSPORTS.map((p) => (
          <button
            key={p.code}
            className={p.code === passport ? 'on' : ''}
            onClick={() => { setPassport(p.code); toast(`Viewing as ${p.label}`); }}
          >
            {p.flag} {p.label}
          </button>
        ))}
      </div>

      {order.filter((v) => buckets[v]).map((v) => (
        <section key={v} style={{ marginBottom: 26 }}>
          <div className="sh">
            <div>
              <h2>{v === 'allowed' ? 'You can likely buy' : v === 'conditions' ? 'Special conditions may apply' : 'Likely not available'}</h2>
              <p>{buckets[v]!.homes.length} sample home{buckets[v]!.homes.length === 1 ? '' : 's'} · heuristic verdict, verify with a local lawyer</p>
            </div>
          </div>
          <div className="clist">
            {buckets[v]!.homes.map((l) => (
              <div className="ci" key={l.id}>
                <span><b>{l.title}</b><br /><span style={{ color: 'var(--b-muted)' }}>{cityName(l.city)}</span></span>
                <span style={{ textAlign: 'right' }}><EligibilityChip passport={passport} listing={l} /></span>
              </div>
            ))}
          </div>
        </section>
      ))}

      <p className="note" style={{ maxWidth: 760 }}>
        These verdicts come from a simplified sample rule set baked into this design preview. Real
        cross-border ownership rules are set by each jurisdiction, change without notice, and depend
        on your status (resident, NRI, OCI, company). Nothing here is legal or tax advice.
      </p>
    </main>
  );
}

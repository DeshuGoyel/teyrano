// P02 Search results. Reads ?city=&budget=&beds=&passport=, applies the same filters as
// Home, and shows a grid + approximate map split. Sorting is on the INR-equivalent all-in.
import { useEffect, useMemo, useState } from 'react';
import { LISTINGS, FX, cityName } from '../data/sample';
import { applyFilters, type Filters } from '../lib/filter';
import { allInCost } from '../lib/cost';
import { convertMoney, useBuyer } from '../store';
import { ListingCard } from '../../components/ui/listingCard';
import { EmptyState } from '../../components/ui/primitives';
import { MapPanel } from '../../components/ui/sections';
import type { PassportCode } from '../types';

export function Search({ query, navigate }: { query: URLSearchParams; navigate: (to: string) => void }) {
  const buyer = useBuyer();
  const [city, setCity] = useState(query.get('city') ?? 'all');
  const [budget, setBudget] = useState(query.get('budget') ?? '0');
  const [beds, setBeds] = useState(Number(query.get('beds') ?? 0));
  const [sort, setSort] = useState<'price-asc' | 'price-desc' | 'checks'>('price-asc');
  const open = (id: string) => navigate(`/home/${id}`);

  // Honour a passport chosen in the search form so chips/pins/prices re-render (AC3).
  const qp = query.get('passport') as PassportCode | null;
  const { passport: buyerPassport, setPassport: setBuyerPassport, onlyBuyable: buyerOnlyBuyable } = buyer;
  useEffect(() => {
    if (qp && qp !== buyerPassport) {
      setBuyerPassport(qp);
    }
  }, [qp, buyerPassport, setBuyerPassport]);

  const filters: Filters = useMemo(
    () => ({ city, category: 'all', budget, beds, onlyBuyable: buyerOnlyBuyable, passport: buyerPassport }),
    [city, budget, beds, buyerOnlyBuyable, buyerPassport]
  );
  const results = useMemo(() => {
    const list = applyFilters(LISTINGS, filters);
    const inrAllIn = (id: string) => {
      const l = LISTINGS.find((x) => x.id === id)!;
      return convertMoney(allInCost(l, FX).total, l.currency, 'INR');
    };
    return [...list].sort((a, b) =>
      sort === 'checks'
        ? b.checks.filter((c) => c.status === 'passed').length - a.checks.filter((c) => c.status === 'passed').length
        : (sort === 'price-asc' ? 1 : -1) * (inrAllIn(a.id) - inrAllIn(b.id)));
  }, [filters, sort]);

  return (
    <main className="w" style={{ paddingTop: 24 }}>
      <div className="sh">
        <div>
          <h1 style={{ fontSize: 30, letterSpacing: '-.03em', fontWeight: 800 }}>
            {results.length} sample home{results.length === 1 ? '' : 's'}{city !== 'all' ? ` in ${cityName(city)}` : ''}
          </h1>
          <p>Sample data · filter, sort and switch your lens above. Nothing here is a live listing.</p>
        </div>
        <div className="ctabs">
          <select className="sel" aria-label="City" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">All cities</option>
            <option value="dubai">Dubai</option>
            <option value="mumbai">Mumbai</option>
            <option value="bengaluru">Bengaluru</option>
          </select>
          <select className="sel" aria-label="Budget" value={budget} onChange={(e) => setBudget(e.target.value)}>
            <option value="0">Any budget</option><option value="1">Under ₹2 Cr</option>
            <option value="2">₹2–5 Cr</option><option value="3">₹5 Cr +</option>
          </select>
          <select className="sel" aria-label="Minimum bedrooms" value={beds} onChange={(e) => setBeds(Number(e.target.value))}>
            <option value={0}>Any</option><option value={1}>1+</option><option value={2}>2+</option><option value={3}>3+</option>
          </select>
          <select className="sel" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="price-asc">All-in: low to high</option><option value="price-desc">All-in: high to low</option>
            <option value="checks">Most checks shown</option>
          </select>
        </div>
      </div>

      {results.length === 0 ? (
        <EmptyState title="No sample homes match" body="Widen the budget or turn off 'Only homes I can buy' in the lens bar." />
      ) : (
        <>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(2,1fr)' }}>
            {results.map((l) => <ListingCard key={l.id} listing={l} onOpen={open} />)}
          </div>
          <div className="sh"><div><h2>On the map</h2><p>Approximate locations only.</p></div></div>
          <MapPanel listings={results} onOpen={open} />
        </>
      )}
    </main>
  );
}

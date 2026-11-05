// P01 Home (docs/PAGES_BUYER.md). Faithful to design/home_v3.html: hero + search pill +
// category row + a city-tabbed grid + map teaser + trust + cost + cities + steps + agents.
import { useState } from 'react';
import { LISTINGS, CITIES, cityName } from '../data/sample';
import { applyFilters } from '../lib/filter';
import { useBuyer } from '../store';
import { HeroSearch, CategoryRow } from '../../components/ui/search';
import { ListingCard } from '../../components/ui/listingCard';
import { EmptyState } from '../../components/ui/primitives';
import { TrustShowcase, MapPanel, CityTiles, Steps, AgentBand } from '../../components/ui/sections';
import { Calculator } from '../../components/ui/calculator';

export function Home({ navigate }: { navigate: (to: string) => void }) {
  const { onlyBuyable, passport } = useBuyer();
  const [city, setCity] = useState('dubai');
  const [category, setCategory] = useState('all');
  const open = (id: string) => navigate(`/home/${id}`);

  const results = applyFilters(LISTINGS, { city, category, budget: '0', beds: 0, onlyBuyable, passport });
  const cityResults = applyFilters(LISTINGS, { city, category: 'all', budget: '0', beds: 0, onlyBuyable, passport });

  return (
    <>
      <section className="hero">
        <div className="w">
          <div className="hbox">
            <div className="hph b-hero-anim" aria-hidden="true" />
            <div className="hin">
              <span className="kick">🛡️ Design preview · sample homes · checks shown as illustration</span>
              <h1>Find a home abroad you can actually trust.</h1>
              <p>Sample homes in Dubai, Mumbai and Bengaluru, with an estimated all-in price for your passport. This is a design preview built from sample data.</p>
            </div>
          </div>
          <HeroSearch onSubmit={navigate} />
          <CategoryRow selected={category} onSelect={setCategory} />
        </div>
      </section>

      <main className="w">
        <div className="sh" id="homes">
          <div>
            <h2>{category === 'all' ? `Sample homes in ${cityName(city)}` : `${category} in ${cityName(city)}`}</h2>
            <p>Illustrative listings for the preview · every card is marked SAMPLE</p>
          </div>
          <div className="ctabs" role="group" aria-label="Cities">
            {CITIES.map((c) => (
              <button key={c.slug} className={`ctab${c.slug === city ? ' on' : ''}`} onClick={() => setCity(c.slug)}>{c.name}</button>
            ))}
          </div>
        </div>

        <div className="grid">
          {results.length > 0
            ? results.map((l) => <ListingCard key={l.id} listing={l} onOpen={open} />)
            : <EmptyState title="No sample homes match yet" body="Try another category or turn off the passport filter." />}
        </div>

        <div className="sh"><div><h2>Explore on the map</h2><p>Hover a home to find it on the map. Locations are approximate; exact addresses stay private.</p></div></div>
        <MapPanel listings={cityResults} onOpen={open} />

        <TrustShowcase />

        <section className="costs">
          <div>
            <span className="kick2">No surprises at signing</span>
            <h2 className="big-h">What will it really cost you?</h2>
            <p className="lead">Pick your passport and move the price. Every fee shows up before you fall in love with a home, in your own currency. These are estimates.</p>
          </div>
          <Calculator />
        </section>

        <div className="sh"><div><h2>Where people are buying</h2><p>India ⇄ UAE first, with London planned next.</p></div></div>
        <CityTiles onPick={(c) => { setCity(c); document.getElementById('homes')?.scrollIntoView({ behavior: 'smooth' }); }} />

        <div className="sh"><div><h2>Buying from another country, made simple</h2></div></div>
        <Steps />

        <AgentBand />
      </main>
    </>
  );
}

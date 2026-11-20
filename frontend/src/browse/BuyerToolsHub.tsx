import type { MouseEvent } from 'react';

type BuyerToolsHubProps = {
  navigate: (to: string) => void;
  savedCount: number;
  collectionsCount: number;
};

export function BuyerToolsHub({ navigate, savedCount, collectionsCount }: BuyerToolsHubProps) {
  const internalLink = (to: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigate(to);
  };

  return (
    <section className="live-buyer-tools w" aria-labelledby="live-buyer-tools-title">
      <div className="live-buyer-tools-heading">
        <div>
          <p className="live-eyebrow">Buyer tools</p>
          <h2 id="live-buyer-tools-title">Explore what you can do</h2>
          <p>These paths work with the current catalogue, your own inputs, and data kept in this browser.</p>
        </div>
      </div>
      <div className="live-tools-grid">
        <a className="live-tool-card" href="#/search" onClick={internalLink('/search')}>
          <span className="live-tool-kicker">Catalogue</span>
          <h3>Browse homes &amp; property briefs</h3>
          <p>Search current catalogue records. Each listing offers signed-in viewing requests and private issue reports.</p>
          <span className="live-tool-action">Explore homes <span aria-hidden="true">→</span></span>
        </a>
        <a className="live-tool-card" href="/map.html">
          <span className="live-tool-kicker">Markets</span>
          <h3>Market map</h3>
          <p>See cities in the current catalogue snapshot. Markers are approximate city centres, not home locations.</p>
          <span className="live-tool-action">Open market map <span aria-hidden="true">→</span></span>
        </a>
        <a className="live-tool-card" href="#/shortlist" onClick={internalLink('/shortlist')}>
          <span className="live-tool-kicker">Save &amp; compare</span>
          <h3>Saved homes{savedCount ? ` (${savedCount})` : ''}</h3>
          <p>Saved IDs refresh against the active catalogue. Select up to three homes here to compare them.</p>
          <span className="live-tool-action">Open saved homes <span aria-hidden="true">→</span></span>
        </a>
        <a className="live-tool-card" href="#/collections" onClick={internalLink('/collections')}>
          <span className="live-tool-kicker">Organize</span>
          <h3>Collections{collectionsCount ? ` (${collectionsCount})` : ''}</h3>
          <p>Group catalogue homes on this browser. Collections do not sync to an account or another device.</p>
          <span className="live-tool-action">Open collections <span aria-hidden="true">→</span></span>
        </a>
        <a className="live-tool-card live-tool-card-featured" href="#/console" onClick={internalLink('/console')}>
          <span className="live-tool-kicker">Transparency Console</span>
          <h3>Every rupee, every check, one screen</h3>
          <p>All-in cost matrix, payment milestones and verification status on one page — nothing behind a phone number.</p>
          <span className="live-tool-action">Open console <span aria-hidden="true">→</span></span>
        </a>
        <a className="live-tool-card" href="#/costs" onClick={internalLink('/costs')}>
          <span className="live-tool-kicker">Plan costs</span>
          <h3>Cost &amp; rent-vs-buy calculator</h3>
          <p>Enter purchase, loan, rent, and holding-period numbers. No fee rules or currency conversion are guessed.</p>
          <span className="live-tool-action">Open calculator <span aria-hidden="true">→</span></span>
        </a>
      </div>
      <section className="live-tools-unavailable" aria-labelledby="live-tools-unavailable-title">
        <h3 id="live-tools-unavailable-title">Not available in this buyer app</h3>
        <ul>
          <li><strong>Buyer requirement matching:</strong> no matching workflow is connected here.</li>
          <li><strong>Seller contact:</strong> no direct messaging is sent from this buyer app. Viewing requests are available after sign-in.</li>
          <li><strong>Passport eligibility:</strong> not assessed by this app.</li>
        </ul>
      </section>
    </section>
  );
}

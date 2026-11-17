import { formatCatalogueDate, type PublicCatalogueCard } from './publicCatalogue';
import { getCataloguePricePresentation } from './listingPrice';

export function PropertyBrief({ listing, snapshotAt }: {
  listing: PublicCatalogueCard;
  snapshotAt: string | null;
}) {
  const price = getCataloguePricePresentation(listing);
  const location = [listing.city, listing.country_code].filter(Boolean).join(' · ') || 'Not stated';
  const transaction = listing.listing_type?.trim() || 'Not stated';
  const snapshotDate = formatCatalogueDate(snapshotAt);
  const listedDate = formatCatalogueDate(listing.listed_on);
  const facts: Array<[string, string]> = [
    ['Location', location],
    ['Transaction type', transaction],
    [price.label, price.amount],
    ['Property type', listing.property_type || 'Not stated'],
    ['Bedrooms', listing.bedrooms === null ? 'Not stated' : String(listing.bedrooms)],
    ['Bathrooms', listing.bathrooms === null ? 'Not stated' : String(listing.bathrooms)],
    ['Carpet area', listing.carpet_area_sqft === null ? 'Not stated' : `${listing.carpet_area_sqft.toLocaleString('en-US')} sq ft`],
    ['Listed on', listedDate ?? 'Date not supplied'],
    ['Negotiability', listing.is_negotiable ? 'Marked negotiable' : 'Not marked as negotiable'],
  ];
  const unlistedCount = Math.max(0, listing.checks_total - listing.checks.length);

  return <section className="live-panel live-property-brief" aria-labelledby="property-brief-heading">
    <h2 id="property-brief-heading">Property brief</h2>
    <p className="live-brief-provenance">
      Facts below are from the public catalogue record, not independent confirmation. Catalogue snapshot: {snapshotDate ?? 'date not supplied'}.
    </p>
    <dl className="live-brief-facts">
      {facts.map(([label, value]) => <div key={label}>
        <dt>{label}</dt><dd>{value}</dd>
      </div>)}
    </dl>
    <h3>Checks on file</h3>
    <p className="live-brief-count">{listing.checks_filed} of {listing.checks_total} check records filed; {listing.checks_passed} marked passed.</p>
    {listing.checks.length > 0 ? <ul className="live-check-list">
      {listing.checks.map((check) => <li key={check.key}>
        <span className={`live-check-dot ${!check.filed ? 'pending' : check.passed ? 'passed' : 'failed'}`} aria-hidden="true" />
        <div>
          <strong>{check.label}</strong>
          <span>{!check.filed ? 'No result recorded' : check.passed ? 'Passed result recorded' : 'Recorded — did not pass'}</span>
          <span>Source: {check.source || 'Not recorded'}</span>
          <span>Check date: {formatCatalogueDate(check.verified_on) ?? 'Not recorded'}</span>
        </div>
      </li>)}
    </ul> : <p className="live-brief-count">No check details are included in this catalogue response.</p>}
    {unlistedCount > 0 && <p className="live-caveat">{unlistedCount} check categories are not listed individually in this response, so their names and outcomes are unknown here.</p>}
    <p className="live-caveat">Recorded results may be manually entered. They do not establish independent third-party verification.</p>
  </section>;
}

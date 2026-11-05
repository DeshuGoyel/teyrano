// P03 Listing detail. Gallery, facts, the seven checks (each rendered from its status
// and labelled sample), the sticky PriceBox (same allInCost as the card), a can-I-buy
// line, and similar homes. Unknown id -> honest not-found state.
import { LISTINGS, cityName, findListing } from '../data/sample';
import { canBuy } from '../lib/eligibility';
import { useBuyer } from '../store';
import { CheckRow, EligibilityChip, EmptyState } from '../../components/ui/primitives';
import { proofSummary } from '../lib/checks';
import { PriceBox } from '../../components/ui/pricing';
import { Gallery } from '../../components/ui/gallery';
import { ListingCard } from '../../components/ui/listingCard';

export function Detail({ id, navigate }: { id: string; navigate: (to: string) => void }) {
  const { passport, currency, saved, toggleSaved, toast } = useBuyer();
  const listing = findListing(id);
  if (!listing) {
    return <main className="w" style={{ paddingTop: 40 }}><EmptyState title="Home not found" body="That sample home does not exist in this preview." /></main>;
  }
  const elig = canBuy(passport, listing);
  const similar = LISTINGS.filter((l) => l.city === listing.city && l.id !== listing.id).slice(0, 4);
  const isSaved = saved.includes(listing.id);

  return (
    <main className="w" style={{ paddingTop: 24 }}>
      <p style={{ color: 'var(--b-muted)', marginBottom: 12 }}>
        <a href="#/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>← Back to homes</a> · Sample listing · {cityName(listing.city)}
      </p>
      <Gallery listing={listing} />
      <div className="mb" style={{ gridTemplateColumns: '1.3fr 1fr', padding: '22px 0' }}>
        <div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="cb y" style={{ background: 'var(--b-surface-3)', color: 'var(--b-ink-2)' }}>SAMPLE</span>
            <span className="cb m">{proofSummary(listing.checks).verifiedCount}/7 checks · sample, not verified</span>
          </div>
          <h1 style={{ fontSize: 26, letterSpacing: '-.03em', margin: '10px 0 4px' }}>{listing.title}</h1>
          <p style={{ color: 'var(--b-muted)' }}>
            {cityName(listing.city)} · {listing.beds} bed · {listing.baths} bath · {listing.areaSqft.toLocaleString('en-US')} sq ft
            {listing.goldenVisa ? ' · Golden-Visa eligible (illustrative)' : ''}
          </p>

          <h2 style={{ fontSize: 18, margin: '22px 0 6px' }}>The 7 checks</h2>
          <p style={{ color: 'var(--b-ink-2)', fontSize: 14, marginBottom: 8 }}>
            Illustrative only — no verification is connected in this preview. A verified check would show
            its source and date.
          </p>
          <div className="clist">
            {listing.checks.map((c) => <CheckRow key={c.key} check={c} />)}
          </div>

          <h2 style={{ fontSize: 18, margin: '22px 0 6px' }}>Can I buy this?</h2>
          <EligibilityChip passport={passport} listing={listing} />
          <p style={{ fontSize: 13, color: 'var(--b-muted)', marginTop: 8 }}>{elig.rule} Not legal advice.</p>
        </div>

        <div>
          <PriceBox
            listing={listing}
            currency={currency}
            saved={isSaved}
            onSave={() => { toggleSaved(listing.id); toast(isSaved ? 'Removed from saved' : 'Saved to this session only'); }}
            onVisit={() => toast('(demo) Video visits are not wired in this preview.')}
          />
        </div>
      </div>

      {similar.length > 0 && (
        <>
          <div className="sh"><div><h2>Similar sample homes</h2></div></div>
          <div className="grid">{similar.map((l) => <ListingCard key={l.id} listing={l} onOpen={(x) => navigate(`/home/${x}`)} />)}</div>
        </>
      )}
    </main>
  );
}

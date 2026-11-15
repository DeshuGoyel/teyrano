// The sample listing card. Mirrors design/home_v3.html: illustration carousel, ProofBar over the
// image, a SAMPLE chip (never removed - no real listing stands behind it), the green
// ALL-IN figure, an eligibility chip, and label-only icon controls (AC4).
import { useState } from 'react';
import type { SampleListing } from '../../browse/types';
import { useBuyer } from '../../browse/store';
import { canBuy } from '../../browse/lib/eligibility';
import { AllInPrice, EligibilityChip, ProofBar } from './primitives';

// Generic demo artwork, never listing photography. This card only renders SampleListing data.
const SAMPLE_CARD_ILLUSTRATIONS = [
  '/sample-imagery/sample-home-garden.webp',
  '/sample-imagery/sample-home-city.webp',
  '/sample-imagery/sample-home-courtyard.webp',
] as const;

export function ListingCard({ listing, onOpen }: { listing: SampleListing; onOpen: (id: string) => void }) {
  const { passport, currency, saved, compare, toggleSaved, toggleCompare, toast } = useBuyer();
  const [idx, setIdx] = useState(0);
  const n = SAMPLE_CARD_ILLUSTRATIONS.length;
  const illustrationOffset = listing.categories.includes('villa')
    ? (listing.title.toLowerCase().includes('pool') ? 2 : 0)
    : 1;
  const isSaved = saved.includes(listing.id);
  const isCmp = compare.includes(listing.id);
  const dim = canBuy(passport, listing).verdict === 'not-allowed';

  const step = (d: number) => setIdx((i) => (i + d + n) % n);

  return (
    <article className={`card${dim ? ' dim' : ''}`} onClick={() => onOpen(listing.id)} style={{ cursor: 'pointer' }}>
      <div className="media">
        <div className="slides" style={{ transform: `translateX(-${idx * 100}%)` }}>
          {SAMPLE_CARD_ILLUSTRATIONS.map((_, i) => (
            <div className="slide" key={i}>
              <PhotoSlide imageIndex={illustrationOffset + i} />
            </div>
          ))}
        </div>
        <ProofBar checks={listing.checks} />
        <button
          className="heart"
          aria-label={isSaved ? 'Remove from saved' : 'Save this home'}
          aria-pressed={isSaved}
          onClick={(e) => {
            e.stopPropagation();
            toggleSaved(listing.id);
            toast(isSaved ? 'Removed from saved' : 'Saved to this session only');
          }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 21s-7.5-4.6-9.5-9.1C1 8.4 3.2 5 6.7 5c2.1 0 3.6 1.2 5.3 3.1C13.7 6.2 15.2 5 17.3 5 20.8 5 23 8.4 21.5 11.9 19.5 16.4 12 21 12 21z"
              fill={isSaved ? '#e8463a' : 'rgba(0,0,0,.35)'}
              stroke="#fff"
              strokeWidth="2"
            />
          </svg>
        </button>
        {n > 1 && (
          <>
            <button className="arr l" aria-label="Previous illustration" onClick={(e) => { e.stopPropagation(); step(-1); }}>‹</button>
            <button className="arr r" aria-label="Next illustration" onClick={(e) => { e.stopPropagation(); step(1); }}>›</button>
            <div className="dots" aria-hidden="true">
              {SAMPLE_CARD_ILLUSTRATIONS.map((_, i) => (<i key={i} className={i === idx ? 'on' : ''} />))}
            </div>
          </>
        )}
        <span className="sampl">SAMPLE · ILLUSTRATION</span>
      </div>
      <div className="info">
          <div className="r1">
            <a className="listing-detail-link" href={`#/home/${listing.id}`} onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onOpen(listing.id);
            }}>{listing.title}</a>
          </div>
        <div className="loc">{listing.beds} bed · {listing.areaSqft.toLocaleString('en-US')} sq ft</div>
        <AllInPrice listing={listing} currency={currency} />
        <div className="crow">
          <EligibilityChip passport={passport} listing={listing} />
          <button
            className={`cmpb${isCmp ? ' on' : ''}`}
            aria-pressed={isCmp}
            onClick={(e) => {
              e.stopPropagation();
              const ok = toggleCompare(listing.id);
              if (!ok) toast('Compare up to 3 homes');
            }}
          >
            {isCmp ? '✓ Comparing' : '+ Compare'}
          </button>
        </div>
      </div>
    </article>
  );
}

function PhotoSlide({ imageIndex }: { imageIndex: number }) {
  return (
    <img className="ph" src={SAMPLE_CARD_ILLUSTRATIONS[imageIndex % SAMPLE_CARD_ILLUSTRATIONS.length]}
      alt="AI-generated sample architecture illustration; not a photograph of this listed home"
      loading="lazy" decoding="async" style={{ position: 'relative', display: 'block', width: '100%', height: '100%', objectFit: 'cover', padding: 0 }} />
  );
}

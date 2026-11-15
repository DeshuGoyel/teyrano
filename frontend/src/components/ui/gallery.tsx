// Gallery: 1 big + small thumbs on desktop, one swipeable frame on mobile, and a
// fullscreen lightbox with arrow-key navigation (AC4). Photos are labelled placeholders.
import { useEffect, useState } from 'react';
import type { SampleListing } from '../../browse/types';
import { Modal } from './overlay';

function Frame({ alt, tone, decorative }: { alt: string; tone: number; decorative?: boolean }) {
  // On the grid the frames sit inside the labelled "Open photo gallery" button; marking
  // them decorative keeps their caption text out of the button's accessible-name check
  // (visible text that isn't in the name was an axe mismatch). In the lightbox they are
  // real images and keep their role/label.
  if (decorative) {
    // No visible caption: the enclosing "Open photo gallery" button already names the
    // control, and any on-screen text here would break axe's name/visible-text match.
    return <div className={`ph t${((tone - 1) % 3) + 1} slide`} aria-hidden="true" />;
  }
  return (
    <div className={`ph t${((tone - 1) % 3) + 1} slide`} role="img" aria-label={alt}>
      <span>{alt}</span>
    </div>
  );
}

export function Gallery({ listing }: { listing: SampleListing }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const photos = listing.photos;
  const openGallery = () => { setI(0); setOpen(true); };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % photos.length);
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, photos.length]);

  return (
    <>
      <div className="mg" style={{ cursor: 'zoom-in' }} onClick={openGallery}
        role="button" tabIndex={0} aria-label="Open photo gallery"
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); openGallery(); } }}>
        {photos.slice(0, 3).map((p, idx) => <Frame key={idx} alt={p.alt} tone={idx + 1} decorative />)}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} label={`${listing.title} photo gallery`}>
        <div style={{ padding: 6 }}>
          <Frame alt={photos[i]?.alt ?? ''} tone={(i ?? 0) + 1} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: 16 }}>
          <button className="btn o sm" aria-label="Previous photo" onClick={() => setI((x) => (x - 1 + photos.length) % photos.length)}>‹ Prev</button>
          <span style={{ alignSelf: 'center', color: 'var(--b-muted)' }}>{(i + 1)} / {photos.length} · sample placeholder</span>
          <button className="btn o sm" aria-label="Next photo" onClick={() => setI((x) => (x + 1) % photos.length)}>Next ›</button>
        </div>
      </Modal>
    </>
  );
}

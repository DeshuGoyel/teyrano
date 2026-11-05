// Phase 4: the /dev/ui showcase. Every shared component in every state, on one page,
// so a reviewer (and the design audit) can see SAMPLE chips, Estimate notes, all three
// eligibility verdicts, all check statuses, empty/loading/error surfaces, the modal,
// the toast and the compare tray without clicking through the whole app.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { LISTINGS } from './data/sample';
import { useBuyer } from './store';
import { canBuy } from './lib/eligibility';
import {
  AllInPrice, Badge, CheckRow, EligibilityChip, EmptyState, Photo, ProofBar, Skeleton, VerifiedRing,
} from '../components/ui/primitives';
import { Modal, Toast } from '../components/ui/overlay';
import { PriceBox } from '../components/ui/pricing';
import { ListingCard } from '../components/ui/listingCard';
import { Gallery } from '../components/ui/gallery';
import { CategoryRow, HeroSearch } from '../components/ui/search';
import { Calculator } from '../components/ui/calculator';
import { AgentBand, CityTiles, MapPanel, Steps, TrustShowcase } from '../components/ui/sections';

function Row({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <>
      <section className="sh" style={{ marginTop: 34 }}>
        <div><h2>{title}</h2>{note && <p>{note}</p>}</div>
      </section>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>{children}</div>
    </>
  );
}

export function DevUi({ navigate }: { navigate: (to: string) => void }) {
  const { passport, currency, toast } = useBuyer();
  const [modalOpen, setModalOpen] = useState(false);
  const [cat, setCat] = useState('all');
  const sample = LISTINGS[0]!;
  const statuses = ['passed', 'in-progress', 'exception'] as const;

  return (
    <main className="w" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <div className="sh">
        <div>
          <h1 style={{ fontSize: 30, letterSpacing: '-.03em', fontWeight: 800 }}>Component showcase <Badge kind="sample" /></h1>
          <p>Every buyer component, every state, sample data only. Not part of the buyer journey — <a href="#/" onClick={(e) => { e.preventDefault(); navigate('/'); }}>back to homes</a>.</p>
        </div>
      </div>

      <Row title="Badges" note="SAMPLE / Estimate / Founding / Coming — the first two are load-bearing honesty labels.">
        <Badge kind="sample" /><Badge kind="estimate" /><Badge kind="founding" /><Badge kind="coming" />
      </Row>

      <Row title="ProofBar + VerifiedRing" note="Always 7 slots; the label says 'sample', never 'all passed'.">
        <div style={{ width: '100%', maxWidth: 340 }}>{LISTINGS.slice(0, 3).map((l) => <ProofBar key={l.id} checks={l.checks} />)}</div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <VerifiedRing passed={2} /><VerifiedRing passed={5} /><VerifiedRing passed={7} />
        </div>
      </Row>

      <Row title="EligibilityChip" note="All three verdicts, rendered through the real canBuy() rule path.">
        {(['allowed', 'conditions', 'not-allowed'] as const).map((v) => {
          const l = LISTINGS.find((x) => canBuy(passport, x).verdict === v) ?? sample;
          return <EligibilityChip key={v} passport={passport} listing={l} />;
        })}
      </Row>

      <Row title="CheckRow" note="The three check states with honest labels.">
        <div style={{ width: '100%', maxWidth: 360 }}>
          {statuses.map((s) => (
            <CheckRow key={s} check={{ key: s, name: `${s} sample check`, status: s, source: s === 'passed' ? 'Registry (sample)' : undefined }} />
          ))}
        </div>
      </Row>

      <Row title="Photo + Skeleton + EmptyState" note="Loading and no-data surfaces; photos are designed placeholders.">
        <Photo alt="Placeholder interior — sample" />
        <div style={{ width: '100%', maxWidth: 280 }}><Skeleton label="Loading sample home" /></div>
        <div style={{ width: '100%', maxWidth: 320 }}><EmptyState title="Nothing matches yet" body="Widen the budget or change the passport lens." /></div>
      </Row>

      <Row title="AllInPrice + PriceBox" note="One allInCost() behind every figure; both carry the Estimate note.">
        <AllInPrice listing={sample} currency={currency} />
        <div style={{ width: '100%', maxWidth: 320 }}>
          <PriceBox listing={sample} currency={currency} saved={false}
            onSave={() => toast('(demo) save')} onVisit={() => toast('(demo) visit')} />
        </div>
      </Row>

      <Row title="Overlay: Modal + Toast" note="Modal traps focus, closes on Esc/backdrop; toast is the store's live message.">
        <button className="btn p" onClick={() => setModalOpen(true)}>Open modal</button>
        <button className="btn o" onClick={() => toast('Toast fired — this is the real component')}>Fire toast</button>
      </Row>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} label="Showcase dialog">
        <div style={{ padding: 24 }}>
          <h3 style={{ fontSize: 18 }}>Dialog content</h3>
          <p style={{ color: 'var(--b-ink-2)', margin: '8px 0 16px' }}>Tab is trapped inside; Esc closes and focus returns to the trigger.</p>
          <button className="btn p" onClick={() => setModalOpen(false)}>Close</button>
        </div>
      </Modal>

      <Row title="Search pill + CategoryRow">
        <div style={{ width: '100%' }}>
          <HeroSearch onSubmit={navigate} />
          <div style={{ marginTop: 18 }}><CategoryRow selected={cat} onSelect={setCat} /></div>
        </div>
      </Row>

      <Row title="ListingCard" note="Full interactive card: carousel, heart, compare, labelled icon buttons.">
        <div className="grid" style={{ width: '100%', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>
          {LISTINGS.slice(0, 2).map((l) => <ListingCard key={l.id} listing={l} onOpen={(id) => navigate(`/home/${id}`)} />)}
        </div>
      </Row>

      <Row title="Gallery" note="Placeholder frames + keyboard-navigable lightbox.">
        <div style={{ width: '100%' }}><Gallery listing={sample} /></div>
      </Row>

      <Row title="Calculator">
        <div style={{ width: '100%' }}><Calculator /></div>
      </Row>

      <Row title="MapPanel" note="Self-contained approximate pins — no tiles, no network.">
        <div style={{ width: '100%' }}><MapPanel listings={LISTINGS.slice(0, 5)} onOpen={(id) => navigate(`/home/${id}`)} /></div>
      </Row>

      <Row title="Home sections" note="TrustShowcase, CityTiles, Steps, AgentBand as used on the homepage.">
        <div style={{ width: '100%' }}>
          <TrustShowcase />
          <CityTiles onPick={() => undefined} />
          <Steps />
          <AgentBand />
        </div>
      </Row>

      <div style={{ marginTop: 30 }}><Toast /></div>
    </main>
  );
}

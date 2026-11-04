// Shared buyer UI primitives (typed props, mobile-first, a11y). Presentation only:
// they never assert a live capability. Every "sample"/"estimate" label is load-bearing
// and enforced by scripts/design_audit.py (buyer scan).
import React, { useState } from 'react';
import type { Currency, HomeCheck, SampleListing } from '../../browse/types';
import { proofSummary, statusLabel } from '../../browse/lib/checks';
import { canBuy, type Verdict } from '../../browse/lib/eligibility';
import type { PassportCode } from '../../browse/types';
import { formatMoney } from '../../browse/lib/money';
import { allInCost } from '../../browse/lib/cost';
import { FX } from '../../browse/data/sample';
import { displayMoney } from '../../browse/store';

// ---- Badge: SAMPLE / Estimate / Founding / Coming 2027 ----
export function Badge({ kind }: { kind: 'sample' | 'estimate' | 'founding' | 'coming' }) {
  const text = { sample: 'SAMPLE', estimate: 'Estimate', founding: 'Founding', coming: 'Coming 2027' }[kind];
  return <span className={`badge${kind === 'sample' ? ' sampl' : ''}`}>{text}</span>;
}

// ---- EmptyState ----
export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty">
      <b style={{ color: 'var(--b-ink)', fontSize: 17 }}>{title}</b>
      <br />
      {body}
    </div>
  );
}

// ---- Skeleton (loading) ----
export function Skeleton({ label }: { label: string }) {
  // role=status so the aria-label is legal (a bare <div> forbids it) and the placeholder
  // is announced as a live loading region.
  return (
    <div className="card" role="status" aria-busy="true" aria-label={label}>
      <div className="media" style={{ background: 'var(--b-surface-3)' }} />
      <div className="info" style={{ display: 'grid', gap: 8 }}>
        <div style={{ height: 14, width: '70%', background: 'var(--b-surface-3)', borderRadius: 6 }} />
        <div style={{ height: 12, width: '45%', background: 'var(--b-surface-3)', borderRadius: 6 }} />
      </div>
    </div>
  );
}

// ---- VerifiedRing: conic progress from a passed/total count ----
export function VerifiedRing({ passed, total = 7 }: { passed: number; total?: number }) {
  const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
  return <span className="ring" style={{ '--p': pct } as React.CSSProperties} aria-hidden="true" />;
}

// ---- Photo: designed placeholder (no network, never a real listing image) ----
export function Photo({ alt, tone = 1, children }: { alt: string; tone?: number; children?: React.ReactNode }) {
  return (
    <div className={`ph t${((tone - 1) % 3) + 1}`} role="img" aria-label={alt}>
      {children ?? <span>{alt}</span>}
    </div>
  );
}

// ---- ProofBar (signature): always 7 segments; label never claims a real pass ----
export function ProofBar({ checks }: { checks: HomeCheck[] }) {
  const s = proofSummary(checks);
  const segs = Array.from({ length: s.segments }, (_, i) => (i < s.verifiedCount ? 'ok' : i < checks.length ? 'pd' : ''));
  const label =
    s.verifiedCount === s.segments
      ? `${s.verifiedCount}/${s.segments} checks · sample`
      : `${s.verifiedCount}/${s.segments} checks · ${s.inProgressLabel} in progress`;
  return (
    <div className="proof">
      <div className="segs" aria-hidden="true">
        {segs.map((cls, i) => (
          <i key={i} className={cls} />
        ))}
      </div>
      <span className="plab">
        <span className="sh2">✓</span>
        {label}
      </span>
    </div>
  );
}

function verdictClass(v: Verdict): 'y' | 'n' | 'm' {
  if (v === 'allowed') return 'y';
  if (v === 'not-allowed') return 'n';
  return 'm';
}

// ---- EligibilityChip (signature): clickable -> the rule + a source-version line ----
export function EligibilityChip({ passport, listing }: { passport: PassportCode; listing: SampleListing }) {
  const [open, setOpen] = useState(false);
  const res = canBuy(passport, listing);
  const glyph = res.verdict === 'allowed' ? '✓' : res.verdict === 'not-allowed' ? '✗' : '⚠';
  const words = res.verdict === 'allowed' ? 'You can buy here' : res.verdict === 'not-allowed' ? 'Cannot buy here' : 'Buy with conditions';
  return (
    <div style={{ position: 'relative' }}>
      <button
        className={`cb ${verdictClass(res.verdict)}`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        {/* The glyph is decorative; the visible words are the button's accessible name, so
            no aria-label overrides them (that mismatched the visible text under axe). */}
        <span aria-hidden="true">{glyph}</span>
        {words}
      </button>
      {open && (
        <div
          className="box"
          style={{ position: 'absolute', zIndex: 20, marginTop: 6, width: 260, background: '#fff', fontSize: 13 }}
          role="status"
        >
          <div style={{ color: 'var(--b-ink-2)' }}>{res.rule}</div>
          <div className="note">
            Illustrative rule (heuristic, source version <b>eligibility-preview-v1</b>). Not legal advice; the real
            rules are set by each jurisdiction.
          </div>
        </div>
      )}
    </div>
  );
}

// ---- CheckRow: one of the 7 checks, rendered from its status, never asserted ----
export function CheckRow({ check }: { check: HomeCheck }) {
  const ok = check.status === 'passed';
  const color = ok ? 'var(--b-brand)' : check.status === 'exception' ? 'var(--b-red)' : 'var(--b-amber-ink)';
  return (
    <div className="ci">
      <span>{check.name}</span>
      <span style={{ color, fontWeight: 700 }}>
        {statusLabel(check.status)}
        {ok && check.source ? ` · ${check.source} (sample)` : ''}
      </span>
    </div>
  );
}

// ---- AllInPrice (signature): green ALL-IN tag + all-in figure + small list price ----
export function AllInPrice({ listing, currency }: { listing: SampleListing; currency: Currency }) {
  // The single allInCost() fn shared by the card, the detail PriceBox and the compare
  // table, so the same listing can never show two different totals.
  const breakdown = allInCost(listing, FX);
  return (
    <div className="allin">
      <span>
        <span className="lbl">ALL-IN</span>
        <b>{displayMoney(breakdown.total, listing.currency, currency, true)}</b>
      </span>
      <small>list {formatMoney(listing.currency, listing.price, true)}</small>
    </div>
  );
}

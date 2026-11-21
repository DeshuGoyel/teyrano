"use client";

import { useEffect, useMemo, useState } from "react";
import { PROPERTIES } from "@/lib/data";
import { computeMetrics, shortMoney } from "@/lib/metrics";
import { trackFunnel } from "@/lib/analytics";
import PropertyComparisonModal from "./PropertyComparisonModal";
import AdvisorPanel from "./AdvisorPanel";

export default function ShortlistClient() {
  const [selected, setSelected] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    trackFunnel("shortlist_compare", "viewed");
  }, []);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 3
          ? prev
          : [...prev, id];
      if (next.length > prev.length) trackFunnel("shortlist_compare", "started");
      return next;
    });

  const openCompare = () => {
    trackFunnel("shortlist_compare", "completed");
    setModalOpen(true);
  };

  const canCompare = selected.length >= 2;
  const heroWord = useMemo(
    () => (canCompare ? "Compare selected" : "Select 2-3 homes"),
    [canCompare]
  );

  return (
    <>
      <main className="wrap">
        <section className="hero">
          <h1>Compare properties with proof, not brochures.</h1>
          <p>
            Shortlist 2-3 homes and open the Comparison Desk: a ProofBar
            7-point audit, your cash outflow till possession and the exact
            all-in cost difference — side by side.
          </p>
        </section>

        <div className="grid">
          {PROPERTIES.map((p) => {
            const m = computeMetrics(p);
            const active = selected.includes(p.id);
            return (
              <article className="card" key={p.id}>
                <div>
                  <h3>{p.name}</h3>
                  <div className="loc">
                    {p.locality}, {p.city} · {p.builder}
                  </div>
                </div>
                <div className="price-row">
                  <span className="price">
                    {shortMoney(p.basePrice, p.currency)}
                  </span>
                  <span className="psf">
                    {new Intl.NumberFormat().format(m.pricePerSqft)}/sqft
                  </span>
                </div>
                <div className="chips">
                  <span className="chip">{p.config}</span>
                  <span className="chip">Possession {p.possession}</span>
                  <span className="chip">
                    All-in {shortMoney(m.allInCost, p.currency)}
                  </span>
                </div>
                <div className="chips">
                  {(["pass", "warn", "fail"] as const).map((s) =>
                    m.auditScore[s] > 0 ? (
                      <span key={s} className={`badge ${s}`}>
                        {m.auditScore[s]} {s}
                      </span>
                    ) : null
                  )}
                </div>
                <button
                  className={`btn ${active ? "" : "primary"}`}
                  onClick={() => toggle(p.id)}
                  aria-pressed={active}
                >
                  {active
                    ? "✓ In comparison"
                    : selected.length >= 3
                      ? "Remove one to add"
                      : "+ Add to compare"}
                </button>
              </article>
            );
          })}
        </div>

        <AdvisorPanel ids={selected} />
      </main>

      <div className="compare-bar">
        <div className="compare-bar-inner">
          {[0, 1, 2].map((i) => {
            const id = selected[i];
            const p = PROPERTIES.find((x) => x.id === id);
            return (
              <span key={i} className={`slot ${p ? "filled" : ""}`}>
                {p ? (
                  <>
                    {p.name}
                    <button
                      onClick={() => toggle(p.id)}
                      aria-label={`Remove ${p.name}`}
                    >
                      ✕
                    </button>
                  </>
                ) : (
                  `Slot ${i + 1} · empty`
                )}
              </span>
            );
          })}
          <button
            className="btn primary"
            disabled={!canCompare}
            onClick={openCompare}
            style={{ marginLeft: "auto" }}
          >
            {heroWord}
          </button>
        </div>
      </div>

      {modalOpen && (
        <PropertyComparisonModal
          ids={selected}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import type { CompareResponse } from "@/lib/metrics";
import ComparisonMatrix from "./ComparisonMatrix";

export default function PropertyComparisonModal({
  ids,
  onClose,
}: {
  ids: string[];
  onClose: () => void;
}) {
  const [data, setData] = useState<CompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setData(null);
    setError(null);
    fetch("/api/v1/properties/compare", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Comparison failed");
        return json as CompareResponse;
      })
      .then((json) => alive && setData(json))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [ids]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Property comparison"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal">
        <div className="modal-head">
          <div>
            <h2>Comparison Desk</h2>
            <p>
              ProofBar 7-point audit · cash outflow · all-in cost, side by
              side.
            </p>
          </div>
          <button className="btn ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {error && <div className="empty-state">{error}</div>}

        {!data && !error && <div className="empty-state">Loading comparison…</div>}

        {data && (
          <>
            <ComparisonMatrix data={data} />
            <div className="legend">
              <span>
                <span className="dot pass" />
                Clear
              </span>
              <span>
                <span className="dot warn" />
                Caution
              </span>
              <span>
                <span className="dot fail" />
                Blocked
              </span>
              <span style={{ marginLeft: "auto" }}>
                Full view:{" "}
                <a
                  href={`/compare?ids=${ids.join(",")}`}
                  style={{ color: "var(--accent)" }}
                >
                  /compare
                </a>
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

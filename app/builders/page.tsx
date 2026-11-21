import type { Metadata } from "next";
import Link from "next/link";
import { BUILDERS } from "@/lib/seo/builders";

export const metadata: Metadata = {
  title: "Builder Guides — Projects, Prices & Due-Diligence Checks (2026)",
  description:
    "Lodha, Oberoi, Prestige, DLF, Emaar, Sobha, DAMAC and other top builders: project lists, honest pricing method, transfer-cost stacks and the 5-point due-diligence checklist.",
  alternates: { canonical: "/builders" },
};

export default function BuildersPage() {
  return (
    <main className="guide-wrap">
      <h1>Builder guides — projects, prices &amp; checks</h1>
      <div className="answer-box">
        <strong>Quick answer.</strong> Each builder page lists their Teyrano-covered
        projects, the honest way to price them (locality band × size + transfer
        stack), and a 5-point due-diligence checklist: RERA registration, escrow,
        delivery track record, land encumbrance, occupancy certificate.
      </div>
      <ul className="guide-list">
        {BUILDERS.map((b) => (
          <li key={b.slug}>
            <Link href={`/builders/${b.slug}`}>{b.name}</Link>
            <span>
              {" "}
              — {b.projects.length} project{b.projects.length > 1 ? "s" : ""} ·{" "}
              {[...new Set(b.cities.map((c) => c.name))].join(", ")}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}

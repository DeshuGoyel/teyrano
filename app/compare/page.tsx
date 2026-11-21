import type { Metadata } from "next";
import Link from "next/link";
import { buildComparison } from "@/lib/metrics";
import ComparisonMatrix from "@/components/ComparisonMatrix";

export const metadata: Metadata = {
  title: "Property Comparison Desk — All-In Cost & ProofBar Audit",
  description:
    "Compare 2–3 India or Dubai properties side by side: stamp duty, registration, agency and legal fees, cash outflow till possession and the ProofBar 7-point title & RERA audit.",
  alternates: { canonical: "/compare" },
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string | string[] }>;
}) {
  const { ids: idsParam } = await searchParams;
  const raw = Array.isArray(idsParam) ? idsParam.join(",") : (idsParam ?? "");
  const ids = raw.split(",").filter(Boolean);
  const data = buildComparison(ids);

  return (
    <>
      <header className="topbar">
        <span className="logo">
          Teyrano<em>.</em>
        </span>
        <span className="tag">Comparison Desk</span>
        <Link href="/" className="btn ghost" style={{ marginLeft: "auto" }}>
          ← Back to shortlist
        </Link>
      </header>
      <main className="wrap">
        <section className="hero">
          <h1>Comparison Desk</h1>
          <p>
            ProofBar 7-point audit, cash outflow till possession and the
            all-in cost difference for your shortlist.
          </p>
        </section>

        {data.properties.length < 2 ? (
          <div className="empty-state">
            Pick at least 2 properties on the{" "}
            <Link href="/" style={{ color: "var(--accent)" }}>
              shortlist
            </Link>{" "}
            to compare.
          </div>
        ) : (
          <ComparisonMatrix data={data} />
        )}
      </main>
    </>
  );
}

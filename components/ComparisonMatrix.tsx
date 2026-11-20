import type { CompareResponse } from "@/lib/metrics";
import { AUDIT_LABELS, money, shortMoney } from "@/lib/metrics";
import type { WithMetrics } from "@/lib/metrics";
import type { ProofBarAudit, Property } from "@/lib/data";

const AUDIT_ORDER: (keyof ProofBarAudit)[] = [
  "titleClear",
  "builderRera",
  "registryValuation",
  "lienNoc",
  "taxClearance",
  "occupancyCert",
  "builderTrack",
];

export default function ComparisonMatrix({
  data,
}: {
  data: CompareResponse;
}) {
  const { properties, best } = data;

  const isBest = (p: WithMetrics<Property>, key: keyof CompareResponse["best"]) =>
    best[key] === p.id;

  const moneyRow = (
    label: string,
    get: (p: WithMetrics<Property>) => number,
    opts?: { best?: keyof CompareResponse["best"]; short?: boolean }
  ) => (
    <tr key={label}>
      <th className="rowlabel">{label}</th>
      {properties.map((p) => {
        const value = get(p);
        const tag = opts?.best && isBest(p, opts.best);
        return (
          <td key={p.id} className={tag ? "best" : undefined}>
            {opts?.short
              ? shortMoney(value, p.currency)
              : money(value, p.currency)}
            {tag && <span className="best-tag">Lowest</span>}
          </td>
        );
      })}
    </tr>
  );

  return (
    <div className="matrix-scroll">
      <table className="matrix">
        <thead>
          <tr>
            <th className="rowlabel">Metric</th>
            {properties.map((p) => (
              <th key={p.id}>
                {p.name}
                <span
                  style={{
                    display: "block",
                    color: "var(--muted)",
                    fontWeight: 400,
                    fontSize: 12,
                  }}
                >
                  {p.locality}, {p.city} · {p.builder}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="section-label">
            <td colSpan={properties.length + 1}>Headline</td>
          </tr>
          {moneyRow("Base price", (p) => p.basePrice)}
          <tr>
            <th className="rowlabel">Price / sqft</th>
            {properties.map((p) => (
              <td key={p.id} className={isBest(p, "pricePerSqft") ? "best" : undefined}>
                {money(p.metrics.pricePerSqft, p.currency)}
                {isBest(p, "pricePerSqft") && <span className="best-tag">Lowest</span>}
              </td>
            ))}
          </tr>
          <tr>
            <th className="rowlabel">Possession</th>
            {properties.map((p) => (
              <td key={p.id}>{p.possession}</td>
            ))}
          </tr>
          <tr>
            <th className="rowlabel">Configuration</th>
            {properties.map((p) => (
              <td key={p.id}>{p.config}</td>
            ))}
          </tr>

          <tr className="section-label">
            <td colSpan={properties.length + 1}>
              Cash outflow comparison
            </td>
          </tr>
          {moneyRow("Down payment", (p) => p.metrics.downPayment, { short: true })}
          <tr>
            <th className="rowlabel">
              Payment plan
            </th>
            {properties.map((p) => (
              <td key={p.id}>
                {p.metrics.outflowSchedule.map((m) => (
                  <div key={m.label} style={{ marginBottom: 4 }}>
                    <span style={{ color: "var(--muted)" }}>{m.pct}%</span>{" "}
                    {m.label} · {shortMoney(m.amount, p.currency)}
                  </div>
                ))}
              </td>
            ))}
          </tr>
          {moneyRow("Outflow till possession", (p) => p.metrics.outflowTillPossession, {
            short: true,
          })}

          <tr className="section-label">
            <td colSpan={properties.length + 1}>All-in cost breakdown</td>
          </tr>
          {moneyRow("Stamp duty", (p) => p.metrics.stampDuty, { short: true })}
          {moneyRow("Registration fees", (p) => p.metrics.registrationFee, {
            short: true,
          })}
          {moneyRow("Agency fee", (p) => p.metrics.agencyFee, { short: true })}
          <tr>
            <th className="rowlabel">Legal vetting</th>
            {properties.map((p) => (
              <td key={p.id}>{money(p.legalVettingFee, p.currency)}</td>
            ))}
          </tr>
          {moneyRow("All-in total", (p) => p.metrics.allInCost)}
          <tr>
            <th className="rowlabel">All-in cost difference</th>
            {properties.map((p) => {
              const minAllIn = Math.min(
                ...properties.map((q) => q.metrics.allInCost)
              );
              const diff = p.metrics.allInCost - minAllIn;
              return (
                <td key={p.id} className={diff === 0 ? "best" : undefined}>
                  {diff === 0 ? (
                    <>
                      Cheapest option
                      <span className="best-tag">Benchmark</span>
                    </>
                  ) : (
                    <span className="diff">
                      +{shortMoney(diff, p.currency)} vs cheapest
                    </span>
                  )}
                </td>
              );
            })}
          </tr>

          <tr className="section-label">
            <td colSpan={properties.length + 1}>
              ProofBar 7-point audit
            </td>
          </tr>
          <tr>
            <th className="rowlabel">Audit score</th>
            {properties.map((p) => (
              <td key={p.id} className={isBest(p, "auditScore") ? "best" : undefined}>
                <span className="badge pass">{p.metrics.auditScore.pass}/7 pass</span>
                {isBest(p, "auditScore") && (
                  <span className="best-tag">Strongest</span>
                )}
              </td>
            ))}
          </tr>
          {AUDIT_ORDER.map((k) => (
            <tr key={k}>
              <th className="rowlabel">{AUDIT_LABELS[k]}</th>
              {properties.map((p) => (
                <td key={p.id}>
                  <span className={`badge ${p.audit[k].status}`}>
                    {p.audit[k].status === "pass"
                      ? "Clear"
                      : p.audit[k].status === "warn"
                        ? "Caution"
                        : "Blocked"}
                  </span>
                  <span
                    style={{
                      display: "block",
                      color: "var(--muted)",
                      fontSize: 12,
                      marginTop: 4,
                    }}
                  >
                    {p.audit[k].detail}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

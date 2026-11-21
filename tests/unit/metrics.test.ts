import { describe, it, expect } from "vitest";
import { computeMetrics, buildComparison, money, shortMoney } from "@/lib/metrics";
import { PROPERTIES } from "@/lib/data";

const base = PROPERTIES[0];

function prop(overrides: Partial<typeof base> = {}) {
  return { ...base, ...overrides };
}

describe("computeMetrics", () => {
  it("derives price per sqft, duties and all-in cost from the property", () => {
    const p = prop({
      basePrice: 4_23_00_000,
      sqft: 1210,
      stampDutyPct: 6,
      registrationPct: 1,
      agencyFeePct: 1.5,
      legalVettingFee: 25_000,
    });
    const m = computeMetrics(p);
    expect(m.pricePerSqft).toBe(Math.round(4_23_00_000 / 1210));
    expect(m.stampDuty).toBe(Math.round(4_23_00_000 * 0.06));
    expect(m.registrationFee).toBe(Math.round(4_23_00_000 * 0.01));
    expect(m.agencyFee).toBe(Math.round(4_23_00_000 * 0.015));
    expect(m.allInCost).toBe(
      4_23_00_000 +
        Math.round(4_23_00_000 * 0.06) +
        Math.round(4_23_00_000 * 0.01) +
        Math.round(4_23_00_000 * 0.015) +
        25_000
    );
    expect(m.allInOverBase).toBe(m.allInCost - 4_23_00_000);
  });

  it("scales the payment plan to rupee amounts and sums outflow till possession", () => {
    const p = prop({
      basePrice: 1_00_00_000,
      paymentPlan: [
        { label: "Booking", pct: 10 },
        { label: "Possession", pct: 90 },
      ],
    });
    const m = computeMetrics(p);
    expect(m.downPayment).toBe(1_000_000); // 10% of ₹1 Cr = ₹10 L
    expect(m.outflowTillPossession).toBe(1_00_00_000);
    expect(m.outflowSchedule[0]).toMatchObject({ label: "Booking", pct: 10, amount: 1_000_000 });
  });

  it("handles an empty payment plan without crashing", () => {
    const m = computeMetrics(prop({ paymentPlan: [] }));
    expect(m.downPayment).toBe(0);
    expect(m.outflowTillPossession).toBe(0);
  });

  it("scores the 7-point audit as pass/warn/fail counts", () => {
    const m = computeMetrics(prop());
    expect(m.auditScore.total).toBe(7);
    expect(m.auditScore.pass + m.auditScore.warn + m.auditScore.fail).toBe(7);
  });

  it("every shipped property produces finite, positive metrics", () => {
    for (const p of PROPERTIES) {
      const m = computeMetrics(p);
      expect(m.pricePerSqft).toBeGreaterThan(0);
      expect(m.allInCost).toBeGreaterThan(p.basePrice);
      expect(Number.isFinite(m.allInCost)).toBe(true);
    }
  });
});

describe("buildComparison", () => {
  it("returns null bests for fewer than two valid ids", () => {
    const one = buildComparison([PROPERTIES[0].id]);
    expect(one.properties).toHaveLength(1);
    expect(one.best.allInCost).toBeNull();

    const none = buildComparison(["does-not-exist"]);
    expect(none.properties).toHaveLength(0);
    expect(none.best).toEqual({ allInCost: null, pricePerSqft: null, auditScore: null });
  });

  it("ignores unknown ids but keeps the valid ones", () => {
    const res = buildComparison(["nope", PROPERTIES[0].id, PROPERTIES[1].id]);
    expect(res.properties).toHaveLength(2);
  });

  it("marks a unique winner and null on a tie", () => {
    const [a, b] = PROPERTIES;
    const res = buildComparison([a.id, b.id]);
    const cheaper = res.properties.reduce((min, p) =>
      p.metrics.allInCost < min.metrics.allInCost ? p : min
    );
    if (res.properties[0].metrics.allInCost !== res.properties[1].metrics.allInCost) {
      expect(res.best.allInCost).toBe(cheaper.id);
    } else {
      expect(res.best.allInCost).toBeNull();
    }
  });
});

describe("money formatting", () => {
  it("formats INR and AED without decimals", () => {
    expect(money(4_23_00_000, "INR")).toMatch(/₹/);
    expect(money(1_000_000, "AED")).toMatch(/AED/);
    expect(money(100.4, "INR")).toBe("₹100");
  });

  it("shortMoney uses lakh notation for large INR amounts", () => {
    expect(shortMoney(50_00_000, "INR")).toBe("₹50.0 L");
  });
});

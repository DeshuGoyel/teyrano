"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CITIES } from "@/lib/seo/areas";
import { trackFunnel } from "@/lib/analytics";

const inrFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const aedFmt = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "AED",
  maximumFractionDigits: 0,
});

export default function StampDutyCalculator() {
  const [cityKey, setCityKey] = useState("mumbai");
  const [price, setPrice] = useState(10000000);
  const city = CITIES.find((c) => c.key === cityKey)!;
  const fmt = city.key === "dubai" ? aedFmt : inrFmt;

  useEffect(() => {
    trackFunnel("stamp_duty_calculator", "viewed");
  }, []);

  const edited = useRef(false);
  useEffect(() => {
    if (!edited.current) return;
    trackFunnel("stamp_duty_calculator", "started");
    const t = setTimeout(
      () => trackFunnel("stamp_duty_calculator", "completed"),
      1500,
    );
    return () => clearTimeout(t);
  }, [cityKey, price]);

  const rows = useMemo(() => {
    const isDubai = city.key === "dubai";
    const out: { label: string; pct: string; value: number }[] = [];
    out.push({
      label: `Stamp duty / transfer fee (${city.stampNote})`,
      pct: `${city.stampPct}%`,
      value: Math.round((city.stampPct / 100) * price),
    });
    const reg = Math.min((city.regPct / 100) * price, city.regCap ?? Infinity);
    out.push({
      label: `Registration${isDubai ? " / trustee office" : ""} (${city.regPct}%${city.regCap ? `, capped at ${inrFmt.format(city.regCap)}` : ""})`,
      pct: `${city.regPct}%`,
      value: Math.round(reg),
    });
    out.push({
      label: `${isDubai ? "Agency fee" : "GST, society & legal"} (${city.otherNote})`,
      pct: `~${city.otherPct}%`,
      value: Math.round((city.otherPct / 100) * price),
    });
    return out;
  }, [city, price]);

  const total = rows.reduce((s, r) => s + r.value, 0);

  return (
    <div className="calc">
      <div className="calc-inputs">
        <label>
          City
          <select
            value={cityKey}
            onChange={(e) => {
              edited.current = true;
              setCityKey(e.target.value);
            }}
          >
            {CITIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Price ({city.currency})
          <input
            type="number"
            min={city.key === "dubai" ? 200000 : 500000}
            step={city.key === "dubai" ? 50000 : 100000}
            value={price}
            onChange={(e) => {
              edited.current = true;
              setPrice(Math.max(0, Number(e.target.value)));
            }}
          />
        </label>
      </div>
      <table className="calc-table">
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td>{r.label}</td>
              <td className="num">{r.pct}</td>
              <td className="num">{fmt.format(r.value)}</td>
            </tr>
          ))}
          <tr className="calc-total">
            <td>All-in cost above the price</td>
            <td className="num">
              ~{((total / Math.max(price, 1)) * 100).toFixed(1)}%
            </td>
            <td className="num">{fmt.format(total)}</td>
          </tr>
        </tbody>
      </table>
      <p className="calc-note">
        Indicative 2026 figures. Verify the exact duty slab, cess and caps on
        the official {city.key === "dubai" ? "DLD" : city.region} portal before
        you book.
      </p>
    </div>
  );
}

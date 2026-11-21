"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { trackFunnel } from "@/lib/analytics";

const fmt = (cur: "INR" | "AED", n: number) =>
  new Intl.NumberFormat(cur === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency: cur,
    maximumFractionDigits: 0,
  }).format(n);

export default function EmiCalculator() {
  const [cur, setCur] = useState<"INR" | "AED">("INR");
  const [loan, setLoan] = useState(8000000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);

  useEffect(() => {
    trackFunnel("emi_calculator", "viewed");
  }, []);

  const edited = useRef(false);
  const touch = () => {
    edited.current = true;
  };
  useEffect(() => {
    if (!edited.current) return;
    trackFunnel("emi_calculator", "started");
    const t = setTimeout(() => trackFunnel("emi_calculator", "completed"), 1500);
    return () => clearTimeout(t);
  }, [loan, rate, years, cur]);

  const { emi, totalInterest, total } = useMemo(() => {
    const r = rate / 100 / 12;
    const n = years * 12;
    const e = (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    return { emi: Math.round(e), totalInterest: Math.round(e * n - loan), total: Math.round(e * n) };
  }, [loan, rate, years]);

  return (
    <div className="calc">
      <div className="calc-inputs">
        <label>
          Currency
          <select
            value={cur}
            onChange={(e) => {
              touch();
              setCur(e.target.value as "INR" | "AED");
            }}
          >
            <option value="INR">INR ₹</option>
            <option value="AED">AED</option>
          </select>
        </label>
        <label>
          Loan amount
          <input
            type="number"
            min={100000}
            step={100000}
            value={loan}
            onChange={(e) => {
              touch();
              setLoan(Math.max(0, Number(e.target.value)));
            }}
          />
        </label>
        <label>
          Interest rate (%/yr)
          <input
            type="number"
            min={1}
            max={20}
            step={0.05}
            value={rate}
            onChange={(e) => {
              touch();
              setRate(Math.min(20, Math.max(1, Number(e.target.value))));
            }}
          />
        </label>
        <label>
          Tenure (years)
          <input
            type="number"
            min={1}
            max={30}
            value={years}
            onChange={(e) => {
              touch();
              setYears(Math.min(30, Math.max(1, Number(e.target.value))));
            }}
          />
        </label>
      </div>
      <table className="calc-table">
        <tbody>
          <tr>
            <td>Monthly EMI</td>
            <td className="num">{fmt(cur, emi)}</td>
          </tr>
          <tr>
            <td>Total interest over {years} years</td>
            <td className="num">{fmt(cur, totalInterest)}</td>
          </tr>
          <tr className="calc-total">
            <td>Total payable (principal + interest)</td>
            <td className="num">{fmt(cur, total)}</td>
          </tr>
        </tbody>
      </table>
      <p className="calc-note">
        Indicative figures at a flat reducing-balance rate. Your lender&apos;s
        exact rate, processing fee and insurance change the number — get a
        sanctioned quote before booking.
      </p>
    </div>
  );
}

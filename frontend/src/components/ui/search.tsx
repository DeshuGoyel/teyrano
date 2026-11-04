// Hero search pill (overlaps the hero by -38px, collapses to a 2-column card on mobile)
// and the horizontal CategoryRow with an ink underline on the active tab.
import React, { useState } from 'react';
import { CATEGORIES } from '../../browse/data/sample';
import { PASSPORTS } from '../../browse/lib/eligibility';
import { useBuyer } from '../../browse/store';
import type { PassportCode } from '../../browse/types';

export function HeroSearch({ onSubmit }: { onSubmit: (q: string) => void }) {
  const { passport } = useBuyer();
  const [city, setCity] = useState('dubai');
  const [budget, setBudget] = useState('0');
  const [beds, setBeds] = useState('0');
  const [pass, setPass] = useState<PassportCode>(passport);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams({ city, budget, beds, passport: pass });
    onSubmit(`/search?${p.toString()}`);
  };

  return (
    <form className="search" role="search" onSubmit={submit}>
      <div className="fld">
        <label htmlFor="sCity">Where</label>
        <select id="sCity" value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="dubai">Dubai, UAE</option>
          <option value="mumbai">Mumbai, India</option>
          <option value="bengaluru">Bengaluru, India</option>
        </select>
      </div>
      <div className="fld">
        <label htmlFor="sBud">Budget</label>
        <select id="sBud" value={budget} onChange={(e) => setBudget(e.target.value)}>
          <option value="0">Any budget</option>
          <option value="1">Under ₹2 Cr</option>
          <option value="2">₹2–5 Cr</option>
          <option value="3">₹5 Cr +</option>
        </select>
      </div>
      <div className="fld">
        <label htmlFor="sBeds">Bedrooms</label>
        <select id="sBeds" value={beds} onChange={(e) => setBeds(e.target.value)}>
          <option value="0">Any</option>
          <option value="1">1+</option>
          <option value="2">2+</option>
          <option value="3">3+</option>
          <option value="4">4+</option>
        </select>
      </div>
      <div className="fld">
        <label htmlFor="sPass">Your passport</label>
        <select id="sPass" value={pass} onChange={(e) => setPass(e.target.value as PassportCode)}>
          {PASSPORTS.map((p) => (<option key={p.code} value={p.code}>{p.flag} {p.label}</option>))}
        </select>
      </div>
      <button className="sbtn" type="submit" aria-label="Search homes">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
        </svg>
      </button>
    </form>
  );
}

export function CategoryRow({ selected, onSelect }: { selected: string; onSelect: (key: string) => void }) {
  return (
    <div className="cats" role="tablist" aria-label="Categories">
      {CATEGORIES.map(([key, emoji, label]) => (
        <button
          key={key}
          className={`cat${key === selected ? ' on' : ''}`}
          role="tab"
          aria-selected={key === selected}
          onClick={() => onSelect(key)}
        >
          <span aria-hidden="true">{emoji}</span>
          {label}
        </button>
      ))}
    </div>
  );
}

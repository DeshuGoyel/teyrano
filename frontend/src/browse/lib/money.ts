// Money formatting (docs/DESIGN_BUYER.md). Pure, no I/O, fully unit-tested.
// INR in lakh/crore; AED/GBP/USD with international grouping (long + short).
import type { Currency } from '../types';

// Trim trailing zeros: 2.0 -> "2", 8.5 -> "8.5", 1.95 -> "1.95".
function trim(n: number, maxDecimals = 2): string {
  return n
    .toFixed(maxDecimals)
    .replace(/\.?0+$/, '');
}

const CRORE = 10_000_000; // 1 Cr
const LAKH = 100_000; // 1 L

/** Indian grouping with commas per the lakh/crore convention (12,34,567). */
function groupIN(value: number): string {
  const s = Math.round(value).toString();
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3);
  return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
}

/** Format an INR amount as ₹X.XX Cr / ₹X L / ₹<grouped>. */
export function formatINR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= CRORE) return `${sign}₹${trim(abs / CRORE)} Cr`;
  if (abs >= LAKH) return `${sign}₹${trim(abs / LAKH)} L`;
  return `${sign}₹${groupIN(abs)}`;
}

const CODE_ONLY: Currency[] = ['AED', 'USD']; // codes, not symbols, keep it unambiguous

function symbol(c: Currency): string {
  if (c === 'INR') return '₹';
  if (c === 'GBP') return '£';
  return c; // AED, USD render as codes
}

/** Long international grouping: AED 1,950,000 / £1,950,000. */
export function formatIntl(currency: Currency, value: number): string {
  const grouped = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(
    Math.round(value),
  );
  return `${symbol(currency)} ${grouped}`.replace('USD ', 'USD ').trimStart();
}

/** Short form: AED 1.95M / ₹8.5 Cr-style compactness for big numbers, K under 1M. */
export function formatIntlShort(currency: Currency, value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  let compact: string;
  if (abs >= 1_000_000) compact = `${trim(abs / 1_000_000)}M`;
  else if (abs >= 1_000) compact = `${trim(abs / 1_000)}K`;
  else compact = Math.round(abs).toString();
  const sym = CODE_ONLY.includes(currency) ? currency : symbol(currency);
  return `${sym} ${sign}${compact}`;
}

/** Format any currency: INR routes to lakh/crore, others to international grouping. */
export function formatMoney(currency: Currency, value: number, short = false): string {
  if (currency === 'INR') return formatINR(value);
  return short ? formatIntlShort(currency, value) : formatIntl(currency, value);
}

/** convert(amount, from, to, rate) where `rate` is units of `to` per 1 `from`. */
export function convert(amount: number, _from: Currency, _to: Currency, rate: number): number {
  if (_from === _to) return amount;
  return amount * rate;
}

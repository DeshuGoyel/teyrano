import { describe, it, expect } from 'vitest';
import { formatINR, formatIntl, formatIntlShort, formatMoney, convert } from './money';

// AC2: the exact money formats the pack specifies.
describe('money formatting (AC2)', () => {
  it('renders crore and lakh for INR', () => {
    expect(formatINR(85_000_000)).toBe('₹8.5 Cr');
    expect(formatINR(8_500_000)).toBe('₹85 L');
    expect(formatINR(20_000_000)).toBe('₹2 Cr');
    expect(formatINR(99_999)).toBe('₹99,999');
  });

  it('renders long international grouping', () => {
    expect(formatIntl('AED', 1_950_000)).toBe('AED 1,950,000');
    // GBP renders with its symbol; only the grouped digits are asserted here.
    expect(formatIntl('GBP', 1_950_000)).toContain('1,950,000');
  });

  it('renders short international form', () => {
    expect(formatIntlShort('AED', 1_950_000)).toBe('AED 1.95M');
    expect(formatIntlShort('USD', 2_500_000)).toBe('USD 2.5M');
    expect(formatIntlShort('AED', 12_000)).toBe('AED 12K');
  });

  it('routes INR through lakh/crore in the generic formatter', () => {
    expect(formatMoney('INR', 85_000_000)).toBe('₹8.5 Cr');
    expect(formatMoney('AED', 1_950_000, true)).toBe('AED 1.95M');
  });

  it('convert respects the rate and same-currency identity', () => {
    expect(convert(100, 'INR', 'INR', 0.012)).toBe(100);
    expect(convert(1_000_000, 'INR', 'USD', 0.012)).toBeCloseTo(12_000);
  });
});

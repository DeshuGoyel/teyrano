// Eligibility heuristic for the buyer app (docs/DESIGN_BUYER.md).
// TODO(S06/backend): replace heuristic with the eligibility table - not wired.
// Nothing here reads a backend or asserts a real capability: cross-border property
// rules are set by each jurisdiction and change without notice. This is a documented
// illustration so the UI can demo the "LensBar" passport switch. The verdict text must
// always be shown alongside a "not legal advice" line in the UI.
import type { PassportCode, SampleListing } from '../types';

export type Verdict = 'allowed' | 'not-allowed' | 'conditions';

export interface EligibilityResult {
  verdict: Verdict;
  rule: string; // one plain-language sentence, shown next to the chip
}

// The passports the LensBar offers in this sample build. Codes are illustrative.
// `flag` is data, never a label prefix: Windows ships no flag font, so a regional-indicator
// pair paints as its two letters and "🇮🇳 Indian" reads as "IN Indian". The UI renders
// `label` alone, so the sentence means the same thing on every platform.
export const PASSPORTS: { code: PassportCode; label: string; flag: string }[] = [
  { code: 'IN', label: 'Indian', flag: '🇮🇳' },
  { code: 'GB', label: 'British', flag: '🇬🇧' },
  { code: 'AE', label: 'Emirati', flag: '🇦🇪' },
  { code: 'US', label: 'United States', flag: '🇺🇸' },
  { code: 'SG', label: 'Singaporean', flag: '🇸🇬' },
];

export function passportByCode(code: PassportCode) {
  return PASSPORTS.find((p) => p.code === code) ?? PASSPORTS[0]!;
}

/**
 * canBuy(passport, listing): a deterministic, backend-free illustration of how a
 * passport changes which homes are shown as buyable.
 *  - India: residential purchase by a foreign national is restricted, so only an
 *    Indian passport reads "allowed"; everyone else reads "not-allowed".
 *  - UAE: freehold zones are open to foreign buyers ("allowed"); a non-freehold
 *    area is shown as "conditions" (leasehold / local-sponsor terms may apply).
 *  - GB / US: open markets, all passports "allowed".
 */
export function canBuy(passport: PassportCode, listing: SampleListing): EligibilityResult {
  switch (listing.country) {
    case 'IN':
      if (passport === 'IN') {
        return { verdict: 'allowed', rule: 'Indian nationals may buy residential property in India.' };
      }
      return {
        verdict: 'not-allowed',
        rule: 'Foreign nationals generally cannot buy residential property in India; NRI/OCI rules apply.',
      };
    case 'AE':
      if (listing.freehold) {
        return {
          verdict: 'allowed',
          rule: 'Designated freehold zones in the UAE are open to buyers of any nationality.',
        };
      }
      return {
        verdict: 'conditions',
        rule: 'Outside freehold zones the UAE limits ownership to leasehold or local structures.',
      };
    case 'GB':
      return { verdict: 'allowed', rule: 'The UK market is open to foreign buyers; no nationality gate.' };
    case 'US':
      return { verdict: 'allowed', rule: 'The US market is open to foreign buyers; reporting rules may apply.' };
    default: {
      // Exhaustiveness guard: if a country is added to the type without a case here,
      // this branch is reached at runtime and made explicit rather than silently wrong.
      const _exhaustive: never = listing.country;
      return { verdict: 'conditions', rule: `No illustrative rule for ${String(_exhaustive)}.` };
    }
  }
}

// Proof summary for the ProofBar (docs/DESIGN_BUYER.md). Pure, no I/O.
// Invariant the UI relies on and the tests assert: the bar always draws exactly 7
// segments; the filled count equals the number of passed checks; the in-progress
// label equals 7 - passed. A listing can hold at most 7 checks (the verification
// checklist), so an empty slot reads as "not started", never as a hidden check.
import type { CheckStatus, HomeCheck } from '../types';

export const CHECK_SLOTS = 7;

export interface ProofSummary {
  segments: number; // always CHECK_SLOTS
  verifiedCount: number; // passed checks
  inProgressLabel: number; // CHECK_SLOTS - verifiedCount
  exceptions: number; // checks with an exception flag
}

export function proofSummary(checks: HomeCheck[]): ProofSummary {
  const passed = checks.filter((c) => c.status === 'passed').length;
  const exceptions = checks.filter((c) => c.status === 'exception').length;
  return {
    segments: CHECK_SLOTS,
    verifiedCount: passed,
    inProgressLabel: CHECK_SLOTS - passed,
    exceptions,
  };
}

export function statusLabel(status: CheckStatus): string {
  if (status === 'passed') return 'Verified';
  if (status === 'exception') return 'Flagged';
  return 'In progress';
}

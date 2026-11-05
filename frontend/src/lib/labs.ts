/**
 * R1 gated these behind a flag; R1b (docs/slices/R1b.md) ships them ON by default.
 *
 * VITE_LABS_MODULES takes a comma-separated list (same vocabulary as the backend
 * plus two FRONTEND-ONLY tokens - see CAPITAL_AND_INVEST_NOTE). UNSET is the R1b
 * default: every module on. An EXPLICIT empty string ('') is the opt-out - the
 * buyer/CRM surface only, where a disabled module's nav entries and routes
 * disappear from the console entirely.
 *
 * CAPITAL_AND_INVEST_NOTE: 'capital' (Wallet & Plans) and 'invest' (Cross-Border
 * Desk) gate views that are built on CORE endpoints (wallet, fx) which the backend
 * always registers. They exist here as view switches only; the backend deliberately
 * refuses them as LABS_MODULES values, so a build claiming they are "live modules"
 * would be a lie - they are presentation flags.
 *
 * An unknown token fails the build on purpose: a typo ("tube") must not silently
 * ship a console that hides a module the operator believes is enabled.
 */
import type { NavTab } from '../context/AppContext';

export type LabsModule =
  | 'youtube'
  | 'knowledge'
  | 'memory'
  | 'tasks'
  | 'reports'
  | 'automations'
  | 'invest'
  | 'capital';

export const LAB_MODULE_VALUES: readonly LabsModule[] = [
  'youtube',
  'knowledge',
  'memory',
  'tasks',
  'reports',
  'automations',
  'invest',
  'capital',
];

export function parseLabsModules(raw: string | undefined): Set<LabsModule> {
  const enabled = new Set<LabsModule>();
  for (const part of (raw ?? '').split(',')) {
    const token = part.trim().toLowerCase();
    if (!token) continue;
    if (!(LAB_MODULE_VALUES as readonly string[]).includes(token)) {
      throw new Error(
        `VITE_LABS_MODULES contains unknown module '${token}'. Valid values: ${LAB_MODULE_VALUES.join(', ')}.`,
      );
    }
    enabled.add(token as LabsModule);
  }
  return enabled;
}

/** Resolve the enabled set from the raw VITE_LABS_MODULES value.
 * UNSET (undefined) is the R1b default: every module on. An EXPLICIT empty string
 * is the opt-out to the buyer-only surface. This mirrors the backend LABS_MODULES
 * default exactly, so a build that sets neither and a deploy that sets neither show
 * the same surface. An unknown token throws (see parseLabsModules). */
export function resolveEnabledLabs(raw: string | undefined): Set<LabsModule> {
  return raw === undefined ? new Set<LabsModule>(LAB_MODULE_VALUES) : parseLabsModules(raw);
}

// Unset => the R1b default (all modules on). An explicit '' => opt out to the
// buyer-only surface. This mirrors the backend LABS_MODULES default exactly, so a
// build that sets neither and a deploy that sets neither show the same surface.
export const ENABLED_LABS: ReadonlySet<LabsModule> = resolveEnabledLabs(
  import.meta.env.VITE_LABS_MODULES as string | undefined,
);

/** Which labs module gates each console view. Core views are absent (= always on). */
export const VIEW_LABS_MODULE: Partial<Record<NavTab, LabsModule>> = {
  youtube: 'youtube',
  library: 'knowledge',
  chat: 'knowledge',
  dashboard: 'knowledge',
  memory: 'memory',
  tasks: 'tasks',
  reports: 'reports',
  automations: 'automations',
  invest: 'invest',
  monetization: 'capital',
};

/** True when the view is core, or its module is enabled in this build.
 * `enabled` is injectable so the mapping is testable without touching env. */
export function isViewEnabled(tab: NavTab, enabled: ReadonlySet<LabsModule> = ENABLED_LABS): boolean {
  const module = VIEW_LABS_MODULE[tab];
  return module === undefined || enabled.has(module);
}

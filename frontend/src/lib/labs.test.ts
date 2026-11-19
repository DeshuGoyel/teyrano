import { describe, it, expect } from 'vitest';
import {
  LAB_MODULE_VALUES,
  VIEW_LABS_MODULE,
  parseLabsModules,
  resolveEnabledLabs,
  isViewEnabled,
  type LabsModule,
} from './labs';
import type { NavTab } from '../context/AppContext';

// R1 gated the optional views behind a flag; R1b ships them ON by default. The pure
// mapping is still what the nav filter and the route guard read, so with the flag off
// (the opt-out) it hides exactly the nine gated views plus the dashboard (bound to
// 'knowledge' because it renders report and RAG telemetry) - and nothing else.
const ALL_VIEW_TABS: NavTab[] = [
  'properties', 'ai-agent', 'listing-requests', 'crm', 'deal-room', 'monetization', 'family-room',
  'safety-desk', 'invest', 'dashboard', 'library', 'youtube', 'chat', 'tasks',
  'reports', 'memory', 'automations', 'settings', 'profile',
];

describe('parseLabsModules (VITE_LABS_MODULES)', () => {
  it('treats a blank string as "no labs" (the opt-out value)', () => {
    expect(parseLabsModules('').size).toBe(0);
    expect(parseLabsModules(' , ').size).toBe(0);
  });

  it('the parser alone maps undefined to nothing (the default lives in resolveEnabledLabs)', () => {
    expect(parseLabsModules(undefined).size).toBe(0);
  });

  it('parses the comma form, trimming and lowercasing', () => {
    const set = parseLabsModules(' YouTube , knowledge ');
    expect([...set].sort()).toEqual(['knowledge', 'youtube']);
  });

  it('refuses an unknown token instead of silently dropping it', () => {
    expect(() => parseLabsModules('tube')).toThrow(/unknown module 'tube'/);
    expect(() => parseLabsModules('youtube,admin-mode')).toThrow(/admin-mode/);
  });
});

describe('resolveEnabledLabs (the R1b default)', () => {
  it('UNSET enables every module - labs are on by default now', () => {
    const on = resolveEnabledLabs(undefined);
    expect([...on].sort()).toEqual([...LAB_MODULE_VALUES].sort());
    // and every gated view is therefore reachable in the default build
    for (const tab of ALL_VIEW_TABS) {
      expect(isViewEnabled(tab, on)).toBe(true);
    }
  });

  it("an EXPLICIT empty string is the opt-out to the buyer-only surface", () => {
    expect(resolveEnabledLabs('').size).toBe(0);
    expect(isViewEnabled('reports', resolveEnabledLabs(''))).toBe(false);
    expect(isViewEnabled('properties', resolveEnabledLabs(''))).toBe(true);
  });

  it('a partial list enables exactly those modules', () => {
    expect([...resolveEnabledLabs('youtube, knowledge')].sort()).toEqual([
      'knowledge',
      'youtube',
    ]);
  });

  it('an unknown token still breaks the build, default on or off', () => {
    expect(() => resolveEnabledLabs('tube')).toThrow(/unknown module 'tube'/);
  });
});

describe('isViewEnabled with the flag off (the opt-out surface)', () => {
  const off = new Set<LabsModule>();

  it('hides exactly the nine gated views plus the knowledge-bound dashboard', () => {
    const hidden = ALL_VIEW_TABS.filter((tab) => !isViewEnabled(tab, off));
    expect(hidden.sort()).toEqual(
      [
        'automations', 'chat', 'dashboard', 'invest', 'library', 'memory',
        'monetization', 'reports', 'tasks', 'youtube',
      ].sort(),
    );
  });

  it('keeps every core view reachable', () => {
    for (const tab of ['properties', 'ai-agent', 'listing-requests', 'crm', 'deal-room', 'family-room', 'safety-desk', 'settings', 'profile'] as NavTab[]) {
      expect(isViewEnabled(tab, off)).toBe(true);
    }
  });

  it('maps every gated tab to a declared module value', () => {
    for (const module of Object.values(VIEW_LABS_MODULE)) {
      expect(LAB_MODULE_VALUES).toContain(module);
    }
  });
});

describe('isViewEnabled with modules on', () => {
  it('a module only unlocks its own views', () => {
    const youtubeOnly = parseLabsModules('youtube');
    expect(isViewEnabled('youtube', youtubeOnly)).toBe(true);
    expect(isViewEnabled('library', youtubeOnly)).toBe(false);
    expect(isViewEnabled('properties', youtubeOnly)).toBe(true);
  });

  it('all six backend modules plus the two frontend tokens unlock every gated view', () => {
    const everythingOn = parseLabsModules(LAB_MODULE_VALUES.join(','));
    for (const tab of ALL_VIEW_TABS) {
      expect(isViewEnabled(tab, everythingOn)).toBe(true);
    }
  });

  it("'invest' and 'capital' are frontend view switches, not backend routes", () => {
    // The backend LABS_MODULES vocabulary is the six knowledge-workspace modules;
    // these two exist only to hide console views built on core endpoints.
    const BACKEND_MODULE_VALUES = ['youtube', 'knowledge', 'memory', 'tasks', 'reports', 'automations'];
    expect(BACKEND_MODULE_VALUES).not.toContain('invest');
    expect(BACKEND_MODULE_VALUES).not.toContain('capital');
    const backendOnly = new Set<LabsModule>(BACKEND_MODULE_VALUES as LabsModule[]);
    expect(isViewEnabled('invest', backendOnly)).toBe(false);
    expect(isViewEnabled('monetization', backendOnly)).toBe(false);
  });
});

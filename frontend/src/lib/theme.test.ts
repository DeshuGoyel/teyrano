import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  resolveInitialTheme,
  applyTheme,
  initTheme,
  currentTheme,
  toggleTheme,
  THEME_STORAGE_KEY,
} from './theme';

// jsdom has no matchMedia; these tests install a controllable stub so the
// prefers-color-scheme path is exercised rather than silently skipped.
function stubPrefersDark(isDark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('dark') ? isDark : false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

describe('theme controller', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('dark');
    const root = document.documentElement;
    if (!document.querySelector('meta[name="theme-color"]')) {
      const m = document.createElement('meta');
      m.setAttribute('name', 'theme-color');
      m.setAttribute('content', '#FFFFFF');
      document.head.appendChild(m);
    }
    void root;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('honours a saved choice over the system preference', () => {
    stubPrefersDark(true);
    expect(resolveInitialTheme('light')).toBe('light');
    expect(resolveInitialTheme('dark')).toBe('dark');
  });

  it('falls back to the device preference when nothing valid is saved', () => {
    stubPrefersDark(true);
    expect(resolveInitialTheme(null)).toBe('dark');
    stubPrefersDark(false);
    expect(resolveInitialTheme(null)).toBe('light');
    // A corrupt value is not a theme: it degrades to the device default.
    expect(resolveInitialTheme('chartreuse')).toBe('light');
  });

  it('paints the dark attribute and class, and persists only when asked', () => {
    applyTheme('dark', false);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    applyTheme('dark', true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('initTheme reads storage without writing an unmade choice', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(initTheme()).toBe('dark');
    expect(currentTheme()).toBe('dark');
    // Boot re-applies the stored value; it must not fabricate a fresh write.
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('toggleTheme flips and persists, syncing the theme-color meta', () => {
    applyTheme('light', true);
    expect(toggleTheme()).toBe('dark');
    expect(currentTheme()).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')!.getAttribute('content')).toBe('#191C1B');
    expect(toggleTheme()).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')!.getAttribute('content')).toBe('#FFFFFF');
  });
});

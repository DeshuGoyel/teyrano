/**
 * Console theme controller.
 *
 * The dark skin is one attribute on the root element: `data-theme="dark"`, which
 * activates the override sheet at the foot of src/index.css. The `dark` class is
 * set alongside it because Tailwind is configured with `darkMode: 'class'`, so any
 * `dark:` variant a component later adopts resolves against the same state.
 *
 * Resolution order is deliberate:
 *   1. an explicit choice saved in localStorage('teyrano_theme') - the person
 *      clicked the toggle, so their decision wins over the operating system;
 *   2. otherwise the OS preference via prefers-color-scheme;
 *   3. otherwise light.
 * Nothing is invented: the default follows the device, and the saved value is only
 * ever one of the two literal themes.
 */
export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'teyrano_theme';

function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/** The theme to start on: a saved choice, else the device preference. */
export function resolveInitialTheme(stored: string | null | undefined): Theme {
  if (stored === 'light' || stored === 'dark') return stored;
  return systemPrefersDark() ? 'dark' : 'light';
}

/**
 * Paint the theme onto the document and (optionally) persist it. Passing a
 * `theme` always writes the attribute/class; only a persisted call writes
 * localStorage, so reading the OS default at boot does not silently save a
 * choice the user never made.
 */
export function applyTheme(theme: Theme, persist: boolean): Theme {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  // Keep the browser chrome (mobile status bar, overscroll) on the same surface.
  syncThemeColorMeta(theme);
  if (persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Storage can be unavailable (private mode); the in-memory theme still applies.
    }
  }
  return theme;
}

const THEME_COLOR: Record<Theme, string> = { light: '#FFFFFF', dark: '#191C1B' };

function syncThemeColorMeta(theme: Theme) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLOR[theme]);
}

/** Read the saved theme and apply it. Called once at boot, before first paint. */
export function initTheme(): Theme {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    stored = null;
  }
  // Boot does not persist: following the OS preference is not an explicit choice.
  return applyTheme(resolveInitialTheme(stored), false);
}

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Flip the theme, persist the new choice, and return it. */
export function toggleTheme(): Theme {
  return applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
}

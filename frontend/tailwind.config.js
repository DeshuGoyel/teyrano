/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './app.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Teyrano v3 surface stack, now read from the semantic CSS variables in
        // src/index.css (light in :root, dark under [data-theme="dark"]) so a
        // theme flip reaches any surface that uses these tokens. The console
        // currently paints with literal arbitrary-value hex instead, and is
        // recoloured by the override sheet at the foot of index.css; these
        // tokens are the direction of travel and the audited source of truth.
        background: {
          DEFAULT: 'var(--tw-page)',
          secondary: 'var(--tw-surface-2)',
          card: 'var(--tw-surface-2)',
          elevated: 'var(--tw-surface-3)',
        },
        // The only accent in the console. Named by v3 role instead of a numbered
        // ramp: every value below is a v3 anchor or a tone already in use, so the
        // config and docs agree one-to-one and no in-between step is invented.
        brand: {
          DEFAULT: 'var(--tw-brand)',
          hover: 'var(--tw-brand)',
          soft: 'var(--tw-green-soft)',
          line: 'var(--tw-green-border)',
        },
        ink: {
          DEFAULT: 'var(--tw-ink)',
          2: 'var(--tw-ink-2)',
          // v3 ships #7A7F7B, which measures 4.08:1 on white and 3.71:1 on
          // surface-2 - below the AA floor this audit enforces for body text.
          // Muted body text therefore stays at this AA-safe value; the audit's
          // mute floor is deliberately left unchanged. See docs/DESIGN.md.
          muted: 'var(--tw-muted)',
        },
        line: {
          DEFAULT: 'var(--tw-line)',
          strong: 'var(--tw-line-2)',
        },
        amber: {
          DEFAULT: '#B86E10',
          // v3 amber is 3.98:1 on white, so it is a fill/icon colour only. Amber
          // *text* uses this AA-safe darkening (5.42:1 on white).
          text: 'var(--tw-amber-ondark)',
          soft: 'var(--tw-amber-soft)',
        },
        danger: {
          DEFAULT: '#C03A2B',
          text: 'var(--tw-red-ondark)',
          soft: 'var(--tw-red-soft)',
        },
        // Secondary hue, kept because it carries meaning (shared-with-family
        // state) and not decoration.
        teal: {
          DEFAULT: '#0F766E',
          soft: '#E6F4F1',
          line: '#B9D9D4',
        },
        accent: {
          DEFAULT: '#0E7A55',
          hover: '#0A6346',
          light: 'rgba(14, 122, 85, 0.10)',
        },
        // Buyer app palette (docs/DESIGN_BUYER.md) - scoped to src/browse + src/components/ui.
        // Kept under a distinct key so it never collides with the console `brand`/`background`.
        buyer: {
          bg: '#ffffff',
          surface2: '#f7f6f3',
          surface3: '#efede8',
          line: '#e8e6e1',
          ink: '#1d1f1e',
          ink2: '#4a4f4c',
          muted: '#7a7f7b',
          brand: '#0e7a55',
          'brand-hover': '#0a6346',
          'brand-soft': '#e5f3ec',
          amber: '#b86e10',
          'amber-soft': '#fdf2e2',
          red: '#c03a2b',
          'red-soft': '#fbe9e6',
          dark: '#1d1f1e',
        },
      },
      borderRadius: {
        buyer: '18px',
        'buyer-hero': '28px',
        'buyer-input': '12px',
        buyerPill: '999px',
      },
      boxShadow: {
        'buyer-sm': '0 6px 20px rgba(0, 0, 0, 0.08)',
        'buyer-lg': '0 16px 40px -12px rgba(0, 0, 0, 0.25)',
      },
      screens: {
        bxs: '480px',
        bsm: '860px',
        bmd: '1100px',
      },
      fontFamily: {
        // v3 is a single-family system: Plus Jakarta Sans, 400-800. The display
        // role is weight and negative tracking at display sizes, not a second
        // typeface, so no serif key exists any more.
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
      // Depth stays weightless: shadows read as contact shading, not glow. The
      // ink triple follows the v3 ink (#1D1F1E).
      boxShadow: {
        sm: '0 1px 2px rgba(29, 31, 30, 0.04)',
        DEFAULT: '0 1px 3px rgba(29, 31, 30, 0.06), 0 1px 2px rgba(29, 31, 30, 0.04)',
        md: '0 2px 6px rgba(29, 31, 30, 0.05), 0 1px 2px rgba(29, 31, 30, 0.04)',
        lg: '0 8px 20px -8px rgba(29, 31, 30, 0.10), 0 2px 6px rgba(29, 31, 30, 0.04)',
        xl: '0 16px 32px -16px rgba(29, 31, 30, 0.14)',
        '2xl': '0 24px 48px -24px rgba(29, 31, 30, 0.18)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './app.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Teyrano paper surface stack (mirrors --bg / --surface / --surface2
        // in index.html).
        background: {
          DEFAULT: '#F6F5F2',
          secondary: '#FFFFFF',
          card: '#F1EFEA',
          elevated: '#E6E3DC',
        },
        // Teyrano brand green — the only accent in the console.
        brand: {
          50: '#F1F8F5',
          100: '#E3F0EB',
          200: '#C7E4D8',
          300: '#9FD2BE',
          400: '#4FA98C',
          500: '#1E7F62',
          600: '#0F5C48',
          700: '#0B4738',
          800: '#083528',
          900: '#06231B',
        },
        clay: {
          DEFAULT: '#E8603C',
          soft: '#FBE8E5',
        },
        obsidian: {
          950: '#15171A',
          900: '#2A2E34',
          850: '#3D4148',
          800: '#5F646D',
          700: '#6E737B',
          600: '#D4D0C7',
        },
        accent: {
          DEFAULT: '#0F5C48',
          hover: '#0B4738',
          light: 'rgba(15, 92, 72, 0.10)',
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
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
      // Paper needs weightless depth: shadows read as contact shading, not glow.
      boxShadow: {
        sm: '0 1px 2px rgba(21, 23, 26, 0.04)',
        DEFAULT: '0 1px 3px rgba(21, 23, 26, 0.06), 0 1px 2px rgba(21, 23, 26, 0.04)',
        md: '0 2px 6px rgba(21, 23, 26, 0.05), 0 1px 2px rgba(21, 23, 26, 0.04)',
        lg: '0 8px 20px -8px rgba(21, 23, 26, 0.10), 0 2px 6px rgba(21, 23, 26, 0.04)',
        xl: '0 16px 32px -16px rgba(21, 23, 26, 0.14)',
        '2xl': '0 24px 48px -24px rgba(21, 23, 26, 0.18)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './app.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Teyrano dark surface stack (mirrors --surface / --surface2 / --line
        // in index.html's [data-theme="dark"] block).
        background: {
          DEFAULT: '#0E1110',
          secondary: '#161A19',
          card: '#1D2321',
          elevated: '#22302B',
        },
        // Teyrano brand green — the only accent in the console.
        brand: {
          50: '#E6FBF3',
          100: '#CDF6E7',
          200: '#A9F0D8',
          300: '#7FE0BF',
          400: '#3FBF94',
          500: '#2AA37F',
          600: '#1E7F62',
          700: '#0F5C48',
          800: '#0B4738',
          900: '#06231B',
        },
        clay: {
          DEFAULT: '#E8603C',
          soft: '#FBE8E5',
        },
        obsidian: {
          950: '#0A0C0B',
          900: '#0E1110',
          850: '#121615',
          800: '#161A19',
          700: '#1D2321',
          600: '#262D2A',
        },
        accent: {
          DEFAULT: '#3FBF94',
          hover: '#2AA37F',
          light: 'rgba(63, 191, 148, 0.15)',
        },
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
    },
  },
  plugins: [],
};

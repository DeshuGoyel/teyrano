/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#090C10',
          secondary: '#101520',
          card: '#161D2B',
          elevated: '#1F293D',
        },
        gold: {
          50: '#FDFBF5',
          100: '#F9F4E3',
          200: '#F2E4B8',
          300: '#E6CA65',
          400: '#D4AF37',
          500: '#B8860B',
          600: '#8E6706',
          700: '#644803',
        },
        obsidian: {
          950: '#06080B',
          900: '#090C10',
          850: '#0D1117',
          800: '#111620',
          700: '#182030',
          600: '#222C42',
        },
        accent: {
          DEFAULT: '#D4AF37',
          hover: '#B8860B',
          light: 'rgba(212, 175, 55, 0.15)',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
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

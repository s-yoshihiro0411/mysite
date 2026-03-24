/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Noto Sans JP', 'sans-serif'],
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
        elite: ['"Special Elite"', '"Courier New"', 'monospace'],
      },
      colors: {
        film: {
          950: '#07060a',
          900: '#0f0e0c',
          800: '#1a1714',
          750: '#201d18',
          700: '#242018',
          650: '#2a2620',
          600: '#2e2820',
          550: '#342e26',
          500: '#3a3228',
          400: '#4a4238',
          300: '#6a6258',
          200: '#8a8278',
          100: '#aaa298',
          50:  '#cac2b8',
        },
        paper: {
          50:  '#fdf8f2',
          100: '#f5ede0',
          200: '#ede5d4',
          300: '#d8ccb8',
          400: '#c4b090',
          500: '#a89070',
        },
        gold: {
          light:   '#e8c060',
          DEFAULT: '#d4a030',
          dark:    '#a07820',
        },
        copper: {
          light:   '#d4a080',
          DEFAULT: '#b07050',
          dark:    '#804030',
        },
      },
      boxShadow: {
        polaroid: '0 4px 14px rgba(0,0,0,0.55), 0 2px 6px rgba(0,0,0,0.35)',
        'polaroid-hover': '0 22px 48px rgba(0,0,0,0.75), 0 8px 18px rgba(0,0,0,0.45)',
      },
    },
  },
  plugins: [],
}

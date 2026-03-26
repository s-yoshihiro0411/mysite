/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans:   ['Lato', 'Noto Serif JP', 'sans-serif'],
        serif:  ['"Playfair Display"', 'Georgia', 'serif'],
        jp:     ['"Noto Serif JP"', 'serif'],
        caveat: ['Caveat', 'cursive'],
      },
      colors: {
        dk:  '#1C1A17',
        br:  '#3D2B1F',
        am:  '#B5651D',
        am2: '#C97A2F',
        sd:  '#C8A97E',
        sd2: '#D4B896',
        cr:  '#F5EFE6',
        cr2: '#FAF7F2',
        lt:  '#EDE8E0',
        gy:  '#7A7065',
        gy2: '#A89E94',
        wh:  '#FFFEFB',
        // legacy film colors kept for backwards compat
        film: {
          950: '#07060a', 900: '#0f0e0c', 800: '#1a1714',
          750: '#201d18', 700: '#242018', 600: '#2e2820',
          500: '#3a3228', 400: '#4a4238', 300: '#6a6258',
          200: '#8a8278', 100: '#aaa298', 50: '#cac2b8',
        },
      },
      boxShadow: {
        modal:    '0 16px 56px rgba(0,0,0,0.45)',
        card:     '0 2px 8px rgba(61,43,31,0.05)',
        'card-h': '0 14px 38px rgba(61,43,31,0.12)',
        canvas:   '0 8px 48px rgba(0,0,0,0.62)',
      },
    },
  },
  plugins: [],
}

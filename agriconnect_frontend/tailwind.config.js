/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50:  '#eef7f2',
          100: '#d4ede1',
          200: '#a8dbc2',
          300: '#7ac4a0',
          400: '#52a87e',
          500: '#3b8a64',
          600: '#29684a',
          700: '#1F543A',
          800: '#163E2B',
          900: '#112a1d',
          950: '#0a1b12',
        },
        ivory: {
          50:  '#fdfbf7',
          100: '#f7f3eb',
          200: '#eee7db',
        },
        charcoal: {
          400: '#738076',
          500: '#5e6b62',
          600: '#49544c',
          700: '#374039',
          800: '#272f2a',
          900: '#191d1a',
        },
        sand: {
          DEFAULT: '#e5dfd5',
          light:   '#f0ece3',
        },
        harvest: {
          DEFAULT: '#c68a2e',
          hover:   '#b37924',
          soft:    '#fcf4e8',
        },
        terracotta: {
          DEFAULT: '#b84a39',
          soft:    '#fdf2f0',
        },
      },
      fontFamily: {
        heading: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        sans:    ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'card': '12px',
        'btn':  '8px',
        'panel': '16px',
      },
    },
  },
  plugins: [],
}

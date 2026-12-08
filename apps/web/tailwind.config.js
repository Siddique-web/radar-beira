/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#001D39', deep: '#0A4174', mare: '#49769F',
        mangal: { DEFAULT: '#4E8EA2', dark: '#0A4174', soft: '#BDD8E9' },
        mist: '#6EA2B3', sky: '#7BBDE8', sal: '#BDD8E9', linha: '#9EC4D4'
      },
      fontFamily: {
        display: ['Syne', 'Manrope', 'system-ui', 'sans-serif'],
        sans: ['Manrope', '"Segoe UI"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};

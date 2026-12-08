/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0B2B33', mangal: { DEFAULT: '#0F7A64', dark: '#0A5A4A', soft: '#DDF1EA' },
        mare: '#1D7FA6', sal: '#EAF1F3', linha: '#D3DEE2'
      },
      fontFamily: { sans: ['"Segoe UI"', 'system-ui', '-apple-system', 'Roboto', 'sans-serif'] }
    }
  },
  plugins: []
};

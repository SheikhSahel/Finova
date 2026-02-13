/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui'],
        body: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui'],
      },
      colors: {
        ink: {
          900: '#0b0e12',
          800: '#12161d',
          700: '#1a2029',
          600: '#242c38',
          500: '#313b4b',
        },
        mist: {
          200: '#d9e2ee',
          100: '#eef3f8',
        },
        lime: {
          400: '#a3f46a',
        },
        aqua: {
          400: '#7ee8fa',
        },
      },
      boxShadow: {
        soft: '0 12px 40px rgba(12, 18, 28, 0.18)',
        glow: '0 0 0 1px rgba(163, 244, 106, 0.4), 0 12px 30px rgba(126, 232, 250, 0.25)',
      },
    },
  },
  plugins: [],
}

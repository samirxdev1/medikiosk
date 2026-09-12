/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        base: '#F7F9F8',
        surface: '#FFFFFF',
        primary: '#0F6E5C',
        'primary-dark': '#0A4E41',
        ink: '#1C2624',
        'ink-muted': '#5B6764',
        border: '#DCE3E0',
        alert: '#B3401F',
        'alert-bg': '#FBEAE4',
        caution: '#A5720F',
        success: '#1E7A4C',
        accent: '#D9A441',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans', 'sans-serif'],
      },
      fontSize: {
        display: ['40px', { lineHeight: '1.3', fontWeight: '600' }],
        h1: ['32px', { lineHeight: '1.3', fontWeight: '600' }],
        h2: ['24px', { lineHeight: '1.3', fontWeight: '600' }],
        'body-lg': ['20px', { lineHeight: '1.5', fontWeight: '400' }],
        body: ['18px', { lineHeight: '1.5', fontWeight: '400' }],
        caption: ['15px', { lineHeight: '1.5', fontWeight: '400' }],
      },
      boxShadow: {
        card: '0 1px 3px rgba(28, 38, 36, 0.08)',
      },
    },
  },
  plugins: [],
}

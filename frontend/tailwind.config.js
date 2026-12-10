/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}', './tests/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: '#0F172A',
        indigoPrimary: '#6366F1',
        violetAccent: '#8B5CF6',
        successEmerald: '#10B981',
        surfaceLight: '#F8FAFC',
      },
    },
  },
  plugins: [],
}

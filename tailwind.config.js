/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: { board: '#0b949f', deep: '#0a3b41', ink: '#10292c', paper: '#ffffff' }
    }
  },
  plugins: []
}

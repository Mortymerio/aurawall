/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'accent-color': '#38bdf8',
        'accent-glow': 'rgba(56, 189, 248, 0.4)',
      }
    },
  },
  plugins: [],
}

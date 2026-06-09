/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          gold: '#C9A97A',
          'gold-light': '#D4BA8E',
          'gold-dark': '#B89A6A',
          dark: '#1A1A18',
          'dark-light': '#252520',
          'dark-lighter': '#2E2E28',
          cream: '#F5F0E8',
          'cream-dark': '#E8E3DB',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Times New Roman', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

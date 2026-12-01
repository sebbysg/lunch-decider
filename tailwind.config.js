/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f9f4',
          100: '#dcf1e4',
          200: '#bbe3cd',
          300: '#8ecfab',
          400: '#5cb485',
          500: '#38996a',
          600: '#277a54',
          700: '#206145',
          800: '#1c4e39',
          900: '#184030',
          950: '#0a241a',
        },
      },
    },
  },
  plugins: [],
};

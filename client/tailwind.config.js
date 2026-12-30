/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0faf4',
          100: '#dbf3e4',
          200: '#b9e6cc',
          300: '#8ad3ab',
          400: '#54b783',
          500: '#2f9b64',
          600: '#217c4f',
          700: '#1c6341',
          800: '#184f36',
          900: '#14412d',
          950: '#0a2419',
        },
      },
    },
  },
  plugins: [],
};

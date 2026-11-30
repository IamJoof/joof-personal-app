/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#faf9f6',
        canvas: '#f6f7f5',
        surface: '#ffffff',
        pastel: {
          sage: '#e8f3ec',
          sky: '#e7f2fa',
          peach: '#fdf0e6',
          lavender: '#f1ecfa',
          rose: '#fcebee',
        },
      },
    },
  },
  plugins: [],
};

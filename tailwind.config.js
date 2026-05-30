/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.ts'],
  theme: {
    extend: {
      colors: {
        slate: {
          750: '#243049',
        },
      },
    },
  },
  plugins: [],
};

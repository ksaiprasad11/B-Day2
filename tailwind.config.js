/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        burgundy: '#4a0e12',
        'burgundy-deep': '#26070a',
        cream: '#f5efe6',
        kraft: '#c2a382',
        gold: '#c9a96e',
        'gold-light': '#e3c98f',
        blush: '#e7b7b3',
        'blush-deep': '#a44a52',
      },
      fontFamily: {
        script: ['"Dancing Script"', 'Caveat', 'cursive'],
        hand: ['Caveat', '"Dancing Script"', 'cursive'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        ui: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

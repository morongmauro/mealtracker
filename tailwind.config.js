/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // Los mismos 4 redondeos de src/theme.js (RADIO): 12, 20, 28 y píldora.
  theme: { extend: { borderRadius: { lg: '12px', xl: '12px', '2xl': '20px', '3xl': '28px' } } },
  plugins: [],
};

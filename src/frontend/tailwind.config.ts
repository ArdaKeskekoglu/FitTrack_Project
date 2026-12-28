import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7f4',
          100: '#d5ece4',
          600: '#0f766e',
          700: '#0d5e58',
          800: '#114a46',
        },
      },
    },
  },
  plugins: [],
};

export default config;

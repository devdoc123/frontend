import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef9f1',
          100: '#d6f0dd',
          200: '#aee0bd',
          300: '#79c997',
          400: '#46ad6f',
          500: '#22914f',
          600: '#15743e',
          700: '#115c33',
          800: '#0f4a2b',
          900: '#0d3d25',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;

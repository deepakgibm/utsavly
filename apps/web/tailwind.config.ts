import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FCFBF8',
          100: '#FAF5EE',
          200: '#F3E9DA',
          300: '#E8D8C0',
        },
        maroon: {
          50: '#FDF2F4',
          100: '#F8E1E6',
          600: '#8A1C33',
          700: '#6F1428',
          800: '#5C1124',
          900: '#420B19',
        },
        gold: {
          100: '#F8EED8',
          300: '#E4C687',
          500: '#C69749',
          600: '#A97B31',
          700: '#845D20',
        },
        ink: {
          900: '#24181B',
          700: '#4B3A3E',
          500: '#766368',
        },
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px -8px rgba(42, 24, 27, 0.08)',
        card: '0 2px 14px -2px rgba(42, 24, 27, 0.06)',
      },
    },
  },
  plugins: [],
};

export default config;

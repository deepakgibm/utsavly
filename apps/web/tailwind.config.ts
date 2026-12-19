import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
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
        /* V2.0 Platform Brand System — Royal Plum, Champagne Gold, Warm Ivory */
        plum: {
          50: '#F9F3F9',
          100: '#F2E7F2',
          200: '#EADDE8',
          300: '#D6BED3',
          600: '#6B3868',
          700: '#5E305C',
          800: '#542B52',
          900: '#3E1D3C',
          950: '#271026',
        },
        champagne: {
          100: '#FBF5E8',
          300: '#E5CE9E',
          500: '#C49A52',
          600: '#A57B35',
          700: '#7A571A',
        },
        mauve: {
          50: '#FBF8FB',
          100: '#F5EFF5',
          200: '#EADDE8',
          300: '#D9C2D6',
        },
        canvas: {
          50: '#FFFFFF',
          100: '#FAF7F2',
          200: '#F3ECF1',
          300: '#E4D8E2',
        },
        charcoal: {
          900: '#29242D',
          700: '#4E4554',
          500: '#685E70',
        },
      },
      fontFamily: {
        serif: ['var(--font-cormorant)', 'var(--font-devanagari-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-jakarta)', 'var(--font-devanagari-sans)', 'system-ui', 'sans-serif'],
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

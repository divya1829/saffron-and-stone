/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: '#0D0B0A',
          900: '#12100E',
          850: '#181512',
          800: '#1F1B17',
          700: '#2B2520'
        },
        saffron: {
          400: '#F59A45',
          500: '#E87A24',
          600: '#CC6214'
        },
        terracotta: {
          500: '#C65D3B',
          600: '#A9492A'
        },
        gold: {
          300: '#E7CB7F',
          400: '#D4AF37',
          500: '#B8922E'
        },
        stonecream: {
          100: '#F5EFE6',
          200: '#E3D9CB',
          300: '#C5BCB0',
          400: '#9A8F82'
        }
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
};

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        navy: {
          950: '#060913',
          900: '#0B1120',
          850: '#0F172A',
          800: '#141E33',
          700: '#1E293B',
        },
        brand: {
          500: '#3B82F6',
          600: '#2563EB',
          violet: '#8B5CF6',
        },
      },
      boxShadow: {
        card: '0 4px 24px -4px rgba(0, 0, 0, 0.28)',
        glow: '0 0 24px -6px rgba(59, 130, 246, 0.35)',
      },
    },
  },
  plugins: [],
};


import { fontFamily } from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './src/**/*.{html,js,svelte,ts}',
    ...(process.env.NODE_ENV === 'production' ? ['!./src/ui/MotionTuner.svelte'] : [])
  ],
  theme: {
    extend: {
      colors: {
        dark: '#161616',
        light: '#f5f5f5'
      },
      fontFamily: {
        sans: [...fontFamily.sans],
        mono: ['GeistMono', ...fontFamily.mono]
      },
      fontSize: {
        mini: '14px'
      }
    }
  },
  plugins: []
};

import type { Config } from 'tailwindcss'

export default {
  content: [
    './app.vue',
    './index.vue',
    './components/**/*.{vue,js,ts}',
    './composables/**/*.{js,ts}',
    './pages/**/*.vue',
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          base: '#081420',
          deep: '#06111c',
          surface: '#0d1f2f',
          elevated: '#132b3f',
        },
        text: {
          primary: '#f0ede6',
          secondary: '#b8c2cc',
          dim: '#778899',
        },
        border: {
          default: '#1e3448',
        },
        accent: {
          coral: '#ff6b4a',
          sky: '#38bdf8',
          amber: '#fbbf24',
        },
      },
      fontFamily: {
        body: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-up': 'fade-up 0.45s ease-out both',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config

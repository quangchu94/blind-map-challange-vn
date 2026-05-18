export default defineNuxtConfig({
  compatibilityDate: '2026-05-18',
  css: ['~/assets/css/main.css'],
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  },
  app: {
    baseURL: '/',
    head: {
      title: 'Blind Map Challenge',
      meta: [
        {
          name: 'description',
          content: 'Blind Map Challenge Vietnam geography game',
        },
      ],
    },
  },
})

// https://nuxt.com/docs/api/configuration/nuxt-config
// Required for GitHub Pages project site: https://patient-c.github.io/portfolio/
const BASE_URL = '/portfolio/'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  app: {
    baseURL: BASE_URL,
    head: {
      htmlAttrs: { lang: 'es' },
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: `${BASE_URL}favicon.svg` },
        { rel: 'icon', type: 'image/x-icon', href: `${BASE_URL}favicon.ico`, sizes: '32x32' }
      ],
      meta: [
        { name: 'theme-color', content: '#000000' }
      ]
    }
  },
  runtimeConfig: {
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'https://patient-c.github.io/portfolio'
    }
  },
  nitro: {
    prerender: {
      routes: ['/robots.txt', '/sitemap.xml']
    }
  }
})
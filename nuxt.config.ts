export default defineNuxtConfig({
  compatibilityDate: '2026-12-17',
  devtools: { enabled: false },
  telemetry: false,
  css: ['element-plus/dist/index.css', '~/assets/css/global.css', '~/assets/css/themes.css', '~/assets/css/site.css', '~/assets/css/legacy-article.css', 'viewerjs/dist/viewer.css', '~/assets/css/public-stack.css'],
  modules: ['@element-plus/nuxt', '@nuxtjs/robots', '@nuxtjs/sitemap'],
  // Original N0tsBlogWeb registered Element Plus with its Chinese locale.
  // Without this, pagination total renders "Total 1" instead of "共 1 条".
  elementPlus: { importStyle: false, defaultLocale: 'zh-cn' },
  features: { inlineStyles: true },
  experimental: {
    payloadExtraction: false,
    emitRouteChunkError: 'automatic',
  },
  nitro: {
    esbuild: { options: { target: 'es2022' } },
    preset: 'node-server',
    compressPublicAssets: { gzip: true, brotli: true },
    minify: true,
    sourceMap: false,
    timing: false,
    routeRules: {
      '/manage/**': { headers: { 'cache-control': 'no-store', 'x-frame-options': 'DENY' } },
      '/auth/**': { headers: { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } },
      '/comments/**': { headers: { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } },
    },
    experimental: { database: false },
    rollupConfig: { treeshake: true },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      viewport: 'width=device-width, initial-scale=1.0',
      charset: 'utf-8',
      link: [{ rel: 'icon', href: '/favicon.ico' }],
    },
    // Direction-aware transitions and KeepAlive stack live in app.vue.
    // Nuxt's built-in out-in page transition would destroy the previous page first.
    pageTransition: false,
  },
  sitemap: {
    cacheMaxAgeSeconds: 60,
    autoLastmod: true,
    exclude: ['/manage/**', '/api/**', '/search'],
  },
  robots: {
    disallow: ['/manage', '/api'],
  },
  runtimeConfig: {
    siteUrl: process.env.NUXT_SITE_URL || 'http://localhost:3000',
    databasePath: '.data/blog.sqlite',
    backupSecret: '',
    trustProxy: false,
    smtpUrl: '',
    smtpFrom: '',
    smtpPassword: '',
    public: { siteUrl: process.env.NUXT_SITE_URL || 'http://localhost:3000' },
  },
  typescript: { strict: true, typeCheck: false },
  vite: {
    build: { sourcemap: false, cssMinify: true },
  },
})

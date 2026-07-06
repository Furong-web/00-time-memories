// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // ===== Vercel 部署配置（仅在构建时生效，不影响本地开发） =====
  nitro: {
    preset: 'vercel',
    vercel: {
      config: {
        nodeVersion: '18.x',
      },
    },
  },

  // ===== PWA 支持 =====
  modules: ['@vite-pwa/nuxt'],

  pwa: {
    registerType: 'autoUpdate',
    includeAssets: ['pwa-icon.svg', 'favicon.ico'],
    manifest: {
      name: '千禧冲动',
      short_name: '千禧冲动',
      description: '一段属于 00 后的青春回忆解谜游戏',
      theme_color: '#0a0604',
      background_color: '#0a0604',
      display: 'standalone',
      display_override: ['standalone', 'minimal-ui'],
      orientation: 'portrait-primary',
      lang: 'zh-CN',
      scope: '/',
      start_url: '/',
      icons: [
        {
          src: '/pwa-icon.svg',
          sizes: '192x192',
          type: 'image/svg+xml',
        },
        {
          src: '/pwa-icon.svg',
          sizes: '512x512',
          type: 'image/svg+xml',
          purpose: 'any maskable',
        },
      ],
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,ico,png,svg,mp3,json}'],
      navigateFallback: '/offline.html',
      runtimeCaching: [
        {
          urlPattern: /^https?:\/\/.*\/api\/.*/i,
          handler: 'NetworkFirst',
          method: 'GET',
          strategyName: 'networkFirst',
        },
        {
          urlPattern: /\.(?:mp3|wav|ogg)$/i,
          handler: 'CacheFirst',
          method: 'GET',
          strategyName: 'cacheFirst',
          cacheName: 'qianxi-audio',
          expiration: {
            maxEntries: 10,
            maxAgeSeconds: 60 * 60 * 24 * 30, // 30 天
          },
        },
      ],
    },
    registerWebManifestInRouteRules: true,
    client: {
      installPrompt: true,
      periodicSyncForUpdates: 3600,
    },
  },

  // ===== 移动端优化 =====
  app: {
    head: {
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'apple-mobile-web-app-title', content: '千禧冲动' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'theme-color', content: '#0a0604' },
        { name: 'format-detection', content: 'telephone=no' },
        { name: 'handheldFriendly', content: 'true' },
        { name: 'x5-orientation', content: 'portrait' },
        { name: 'x5-fullscreen', content: 'true' },
        { name: 'x5-page-mode', content: 'app' },
      ],
      link: [
        { rel: 'apple-touch-icon', href: '/pwa-icon.svg', sizes: '192x192' },
        { rel: 'icon', type: 'image/svg+xml', href: '/pwa-icon.svg' },
        { rel: 'manifest', href: '/manifest.json' },
      ],
    },
  },
})

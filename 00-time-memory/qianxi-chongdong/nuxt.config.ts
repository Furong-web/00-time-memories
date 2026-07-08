// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // ===== Nuxt 4 兼容：保持源码在根目录（app.vue / pages / components 等）=====
  srcDir: '.',


  // ===== Zeabur / Node.js 部署模式（SSR） =====

  // ===== PWA 支持（@vite-pwa/nuxt 模块，自动生成 Service Worker 与 manifest）=====
  modules: ['@vite-pwa/nuxt'],

  pwa: {
    registerType: 'autoUpdate',
    includeAssets: ['pwa-icon.svg', 'favicon.ico'],
    manifest: {
      name: '千禧虫洞',
      short_name: '千禧虫洞',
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
      globPatterns: ['**/*.{css,ico,png,svg,json,mp3,wav,ogg}'],
      // 不缓存 .js / .html，避免 Service Worker 缓存旧代码导致页面功能异常
      // JS 和 HTML 由 registerType: 'autoUpdate' 的 SW 自动更新机制处理
      navigateFallback: '/',
      maximumFileSizeToCacheInBytes: 5000000,
      runtimeCaching: [
        {
          urlPattern: /^https?:\/\/.*\/api\/.*/i,
          handler: 'NetworkFirst',
          method: 'GET',
        },
        {
          urlPattern: /\.(?:mp3|wav|ogg)$/i,
          handler: 'CacheFirst',
          method: 'GET',
          options: {
            cacheName: 'qianxi-audio',
            expiration: {
              maxEntries: 10,
              maxAgeSeconds: 60 * 60 * 24 * 30, // 30 天
            },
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
        { name: 'apple-mobile-web-app-title', content: '千禧虫洞' },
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
        // 注意：manifest 由 @vite-pwa/nuxt 模块自动注入，无需手动声明，避免与生成的 manifest 冲突
      ],
    },
  },
})

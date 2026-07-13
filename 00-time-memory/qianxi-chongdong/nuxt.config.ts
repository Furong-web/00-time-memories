// https://nuxt.com/docs/api/configuration/nuxt-config

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // ===== Nuxt 4 兼容：保持源码在根目录（app.vue / pages / components 等）=====
  srcDir: '.',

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
      // 完整离线：预缓存所有 JS / HTML / CSS / 媒体资源
      // 文件名带 hash，配合 autoUpdate 可自动失效旧缓存，避免"缓存旧代码"
      globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,json,mp3,wav,ogg}'],
      navigateFallback: '/',
      // 静态站点没有 /api，导航回退不要拦截接口请求
      navigateFallbackDenylist: [/\/api\//],
      // Nuxt 产物可能较大，放宽单文件缓存上限到 12MB
      maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
      runtimeCaching: [
        {
          // 无后端时（SSG）接口请求直接走网络，失败即失败，避免无谓缓存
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
    // routeRules 注入 manifest <link>，静态预渲染同样需要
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

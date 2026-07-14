<template>
  <div>
    <!-- 正在验证登录 -->
    <div v-if="authLoading" class="auth-loading">
      <div class="loading-content">
        <span class="loading-emoji">💻</span>
        <span class="loading-text">千禧虫洞 · 加载中...</span>
      </div>
      <div class="loading-progress">
        <div class="loading-bar-track">
          <div class="loading-bar-fill" :style="{ width: loadProgress + '%' }"></div>
        </div>
        <span class="loading-percent">{{ loadProgress }}%</span>
      </div>
    </div>
    <!-- 已登录 → 正常渲染 -->
    <NuxtPage v-else-if="authReady" />
    <!-- 未登录 → 什么都不渲染 -->
    <div v-else></div>

    <!-- ===== 全局移动端设置面板 ===== -->


    <!-- ===== PWA 安装提示按钮 ===== -->
    <div v-if="showInstallPrompt" class="pwa-install-banner">
      <div class="pwa-install-content">
        <span class="pwa-install-icon">📻</span>
        <div class="pwa-install-text">
          <span class="pwa-install-title">千禧虫洞</span>
          <span class="pwa-install-desc">添加到桌面，像 App 一样使用</span>
        </div>
        <button class="pwa-install-btn" @click="installPWA">安装</button>
        <button class="pwa-install-close" @click="dismissInstallPrompt">✕</button>
      </div>
    </div>

    <!-- ===== PWA 已安装徽章（仅未展示安装横幅时显示） ===== -->
    <div v-if="pwaInstalled && !showInstallPrompt" class="pwa-installed-badge" title="已安装到桌面">
      <span class="pwa-installed-icon">✓</span>
      <span class="pwa-installed-text">已安装</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useAuth } from '~/composables/useAuth'

const router = useRouter()
const route = useRoute()

const { initAuth, isLoggedIn } = useAuth()

const authLoading = ref(true)
const authReady = ref(false)
const loadProgress = ref(0)

// 不需要登录的页面
const publicPages = ['/login', '/register']

// ===== PWA 安装提示 =====
const showInstallPrompt = ref(false)
const pwaInstalled = ref(false)
let deferredPrompt = null
let installPromptDismissed = false

// 检测 PWA 是否已经安装
function detectPwaInstalled() {
  if (typeof window === 'undefined') return false
  // 1. CSS display-mode: standalone（桌面 PWA + Android PWA）
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  if (window.matchMedia('(display-mode: fullscreen)').matches) return true
  if (window.matchMedia('(display-mode: minimal-ui)').matches) return true
  // 2. iOS Safari "添加到主屏幕"（navigator.standalone）
  if (window.navigator.standalone === true) return true
  return false
}

async function installPWA() {
  if (deferredPrompt) {
    deferredPrompt.prompt()
    const result = await deferredPrompt.userChoice
    if (result.outcome === 'accepted') {
      showInstallPrompt.value = false
      pwaInstalled.value = true
    }
    deferredPrompt = null
  }
}

function dismissInstallPrompt() {
  showInstallPrompt.value = false
  installPromptDismissed = true
  try {
    localStorage.setItem('qianxi_pwa_dismissed', 'true')
  } catch {}
}

// ===== 启动生命周期 =====
onMounted(async () => {
  await initAuth()

  const currentPath = route.path
  const isPublic = publicPages.includes(currentPath)

  if (!isLoggedIn.value) {
    if (!isPublic) {
      router.replace('/login')
    }
    authReady.value = true
  } else {
    if (isPublic) {
      router.replace('/')
    }
    authReady.value = true
  }

  // 加载动画进度条
  const interval = setInterval(() => {
    if (loadProgress.value < 90) {
      loadProgress.value += Math.random() * 15
    } else {
      loadProgress.value = 100
      clearInterval(interval)
    }
  }, 200)

  setTimeout(() => {
    authLoading.value = false
    clearInterval(interval)
    loadProgress.value = 100
  }, 1500)

  // ===== 移动端全局功能初始化 =====

  // 1. PWA 安装监听
  // 3.1 先检测当前是否已安装（iOS / Android / Desktop PWA）
  pwaInstalled.value = detectPwaInstalled()

  if (typeof window !== 'undefined') {
    // 监听 display-mode 变化（用户在浏览器菜单里手动安装）
    const standaloneQuery = window.matchMedia('(display-mode: standalone)')
    const handler = () => {
      const installed = detectPwaInstalled()
      if (installed && !pwaInstalled.value) {
        pwaInstalled.value = true
        showInstallPrompt.value = false
      }
    }
    standaloneQuery.addEventListener('change', handler)
  }

  if (typeof window !== 'undefined' && 'BeforeInstallPromptEvent' in window) {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      // 如果已经安装，就不再保存 deferredPrompt
      if (pwaInstalled.value) return
      deferredPrompt = e
      // 检查是否已被用户关闭
      try {
        installPromptDismissed = localStorage.getItem('qianxi_pwa_dismissed') === 'true'
      } catch {}
      if (!installPromptDismissed && !pwaInstalled.value) {
        // 延迟显示安装横幅
        setTimeout(() => {
          // 再次检测，避免延迟期间用户已安装
          if (!pwaInstalled.value && !showInstallPrompt.value) {
            showInstallPrompt.value = true
          }
        }, 8000)
      }
    })

    window.addEventListener('appinstalled', () => {
      showInstallPrompt.value = false
      pwaInstalled.value = true
    })
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('beforeinstallprompt', () => {})
    window.removeEventListener('appinstalled', () => {})
  }
})
</script>

<style>
/* ===== 全局 CSS 变量 ===== */
:root {
  --scene-scale: 1;
  --texture-resolution: 512;
  --particle-count: 100;
  --night-filter: none;
  --night-bg: transparent;
  --safe-area-top: env(safe-area-inset-top, 0px);
  --safe-area-bottom: env(safe-area-inset-bottom, 0px);
}

/* ===== 夜间/护眼模式 ===== */
.night-mode {
  filter: var(--night-filter);
}
.night-mode body,
.night-mode .auth-loading {
  background: rgba(30, 20, 10, 0.95) !important;
}

/* ===== 省电模式 ===== */
.idle-power-save {
  animation: idleDim 1s ease forwards;
}
@keyframes idleDim {
  to {
    filter: brightness(0.6);
  }
}

/* ===== 全局基础样式 ===== */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}

html, body {
  width: 100%;
  overflow-x: hidden;
  background: #0a0604;
  overscroll-behavior: none;
  -webkit-overflow-scrolling: touch;
}

body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* 防止 iOS 橡皮筋滚动 */
html {
  position: fixed;
  height: 100%;
  overflow: hidden;
}
body {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

::selection {
  background: rgba(255, 215, 0, 0.15);
  color: #ffd700;
}

/* ===== 加载页 ===== */
.auth-loading {
  width: 100vw;
  height: 100vh;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  position: relative;
  padding-top: var(--safe-area-top);
}

.loading-content {
  text-align: center;
  margin-bottom: 30px;
}

.loading-emoji {
  font-size: 52px;
  display: block;
  margin-bottom: 12px;
  animation: loadingBounce 1.2s ease-in-out infinite;
}

@keyframes loadingBounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
}

.loading-text {
  font-size: 16px;
  color: rgba(255, 215, 0, 0.15);
  letter-spacing: 4px;
}

.loading-progress {
  width: 200px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.loading-bar-track {
  flex: 1;
  height: 2px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 2px;
  overflow: hidden;
}

.loading-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 215, 0, 0.3), transparent);
  border-radius: 2px;
  transition: width 0.3s ease;
  animation: barShimmer 2s infinite;
}

@keyframes barShimmer {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 1; }
}

.loading-percent {
  font-size: 11px;
  color: rgba(255, 215, 0, 0.1);
  letter-spacing: 1px;
  min-width: 36px;
  text-align: right;
}

/* ===== PWA 安装横幅 ===== */
.pwa-install-banner {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 9999;
  padding: 12px 16px;
  padding-bottom: calc(12px + var(--safe-area-bottom));
  background: linear-gradient(180deg, rgba(20, 15, 10, 0.97), rgba(10, 6, 4, 0.99));
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(20px);
  animation: bannerSlideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes bannerSlideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.pwa-install-content {
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 420px;
  margin: 0 auto;
}

.pwa-install-icon {
  font-size: 28px;
  flex-shrink: 0;
}

.pwa-install-text {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.pwa-install-title {
  font-size: 14px;
  font-weight: 600;
  color: #e8ddd0;
  letter-spacing: 1px;
}

.pwa-install-desc {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.15);
}

.pwa-install-btn {
  padding: 8px 20px;
  border-radius: 20px;
  border: 1px solid rgba(255, 215, 0, 0.2);
  background: rgba(255, 215, 0, 0.06);
  color: #ffd700;
  font-size: 13px;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  transition: all 0.3s;
}

.pwa-install-btn:hover {
  background: rgba(255, 215, 0, 0.12);
  border-color: rgba(255, 215, 0, 0.3);
}

.pwa-install-close {
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.15);
  font-size: 18px;
  cursor: pointer;
  padding: 4px 6px;
  line-height: 1;
}

/* ===== PWA 已安装徽章（右下角小标） ===== */
.pwa-installed-badge {
  position: fixed;
  bottom: 12px;
  right: 12px;
  z-index: 1500;
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(78, 205, 196, 0.08);
  border: 1px solid rgba(78, 205, 196, 0.2);
  color: rgba(78, 205, 196, 0.6);
  padding: 4px 10px;
  border-radius: 14px;
  font-size: 10px;
  letter-spacing: 1px;
  pointer-events: none;
  user-select: none;
  animation: badgeFadeIn 0.5s ease;
}
@keyframes badgeFadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.pwa-installed-icon {
  font-size: 12px;
  font-weight: 700;
  color: rgba(78, 205, 196, 0.8);
}
.pwa-installed-text {
  font-size: 10px;
  color: rgba(78, 205, 196, 0.55);
}

/* ===== 移动端滚动条美化 ===== */
::-webkit-scrollbar {
  width: 3px;
  height: 3px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.04);
  border-radius: 4px;
}

/* ===== 禁止文本选择 ===== */
.no-select {
  -webkit-user-select: none;
  user-select: none;
}

/* ===== 画质档位 CSS 变量 ===== */
[data-quality="smooth"] {
  --shadow-blur: 4px;
  --blur-strength: 4px;
  --animation-speed: 0.2s;
}
[data-quality="standard"] {
  --shadow-blur: 10px;
  --blur-strength: 10px;
  --animation-speed: 0.3s;
}
[data-quality="hd"] {
  --shadow-blur: 20px;
  --blur-strength: 20px;
  --animation-speed: 0.4s;
}

/* ===== 横竖屏适配 ===== */
@media (orientation: landscape) {
  .landscape-aware {
    flex-direction: row !important;
  }
}
</style>

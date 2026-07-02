<template>
  <div>
    <!-- 正在验证登录 -->
    <div v-if="authLoading" class="auth-loading">
      <div class="loading-content">
        <span class="loading-emoji">💻</span>
        <span class="loading-text">千禧冲动 · 加载中...</span>
      </div>
    </div>
    <!-- 已登录 → 正常渲染 -->
    <NuxtPage v-else-if="authReady" />
    <!-- 未登录 → 什么都不渲染（页面内部会跳转） -->
    <div v-else></div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuth } from '~/composables/useAuth'

const router = useRouter()
const route = useRoute()

const { initAuth, isLoggedIn, loading } = useAuth()

const authLoading = ref(true)
const authReady = ref(false)

// 不需要登录的页面
const publicPages = ['/login', '/register']

onMounted(async () => {
  await initAuth()

  const currentPath = route.path
  const isPublic = publicPages.includes(currentPath)

  if (!isLoggedIn.value) {
    if (!isPublic) {
      // 未登录且不在公开页 → 跳转登录
      router.replace('/login')
    }
    // 在公开页 → 正常显示
    authLoading.value = false
    authReady.value = true
  } else {
    // 已登录且在登录/注册页 → 跳首页
    if (isPublic) {
      router.replace('/')
    }
    authLoading.value = false
    authReady.value = true
  }
})
</script>

<style>
/* 全局基础样式 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}
html, body {
  width: 100%;
  overflow-x: hidden;
  background: #0a0604;
}
body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
::selection {
  background: rgba(255, 215, 0, 0.15);
  color: #ffd700;
}

.auth-loading {
  width: 100vw;
  height: 100vh;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.loading-content {
  text-align: center;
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
</style>

/**
 * 全局认证状态管理
 * 提供 login / register / logout / user 等响应式状态
 */
import { ref, computed } from 'vue'

// ===== 单例状态（模块级，各组件共享） =====
const user = ref(null)          // { username, nickname }
const loading = ref(true)       // 正在验证 token
const error = ref('')

const TOKEN_KEY = 'qianxi_auth_token'

// ===== token 工具 =====
function getToken() {
  if (import.meta.client) {
    return localStorage.getItem(TOKEN_KEY)
  }
  return null
}

function setToken(token) {
  if (import.meta.client) {
    localStorage.setItem(TOKEN_KEY, token)
  }
}

function removeToken() {
  if (import.meta.client) {
    localStorage.removeItem(TOKEN_KEY)
  }
}

// ===== 认证状态 =====
const isLoggedIn = computed(() => !!user.value)
const isAdmin = computed(() => user.value?.isAdmin ?? false)

// ===== 初始化：页面加载时从 token 恢复登录 =====
async function initAuth() {
  loading.value = true
  error.value = ''
  const token = getToken()
  if (!token) {
    loading.value = false
    return
  }
  try {
    const res = await $fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (res.success) {
      user.value = res.data.user
    } else {
      removeToken()
    }
  } catch {
    removeToken()
  }
  loading.value = false
}

// ===== 登录 =====
async function login(username, password) {
  error.value = ''
  try {
    const res = await $fetch('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    })
    if (res.success) {
      setToken(res.data.token)
      user.value = res.data.user
      return true
    }
    error.value = res.error || '登录失败'
    return false
  } catch (e) {
    error.value = e.data?.error || e.message || '网络错误，请重试'
    return false
  }
}

// ===== 注册 =====
async function register(username, password, nickname) {
  error.value = ''
  try {
    const res = await $fetch('/api/auth/register', {
      method: 'POST',
      body: { username, password, nickname },
    })
    if (res.success) {
      setToken(res.data.token)
      user.value = res.data.user
      return true
    }
    error.value = res.error || '注册失败'
    return false
  } catch (e) {
    error.value = e.data?.error || e.message || '网络错误，请重试'
    return false
  }
}

// ===== 登出 =====
function logout() {
  removeToken()
  user.value = null
  error.value = ''
}

export function useAuth() {
  return {
    user,
    loading,
    error,
    isLoggedIn,
    isAdmin,
    initAuth,
    login,
    register,
    logout,
  }
}

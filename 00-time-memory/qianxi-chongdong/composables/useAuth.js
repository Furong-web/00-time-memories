/**
 * 全局认证状态管理
 * 提供 login / register / logout / user 等响应式状态
 *
 * 双轨模式（离线 / GitHub Pages 静态部署友好）：
 *   - 优先使用云端后端（Vercel + TiDB Cloud 等），与原有逻辑完全一致
 *   - 当后端不可用（静态站点 / 离线）时，自动回退到「浏览器本地账号」
 *     账号与进度都存储在 localStorage，因此离线也能登录、游玩、存档
 */
import { ref, computed } from 'vue'

// ===== 云端 token（JWT） =====
const TOKEN_KEY = 'qianxi_auth_token'
// ===== 本地账号体系 =====
const LOCAL_USER_KEY = 'qianxi_local_user'      // 当前登录的本地用户
const LOCAL_ACCOUNTS_KEY = 'qianxi_local_accounts' // 本地账号列表

// ===== token / 本地用户 工具 =====
function getToken() {
  if (import.meta.client) return localStorage.getItem(TOKEN_KEY)
  return null
}
function setToken(token) {
  if (import.meta.client) localStorage.setItem(TOKEN_KEY, token)
}
function removeToken() {
  if (import.meta.client) localStorage.removeItem(TOKEN_KEY)
}

function getLocalUser() {
  if (!import.meta.client) return null
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
function setLocalUser(u) {
  if (import.meta.client) localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(u))
}
function clearLocalUser() {
  if (import.meta.client) localStorage.removeItem(LOCAL_USER_KEY)
}

function getLocalAccounts() {
  if (!import.meta.client) return []
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}
function saveLocalAccounts(list) {
  if (import.meta.client) localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(list))
}

// ===== 本地密码哈希（仅用于本地校验，非高安全场景） =====
async function hashPassword(pw) {
  if (import.meta.client && globalThis.crypto?.subtle) {
    try {
      const data = new TextEncoder().encode(pw)
      const digest = await globalThis.crypto.subtle.digest('SHA-256', data)
      return 'sha256:' + Array.from(new Uint8Array(digest))
        .map(b => b.toString(16).padStart(2, '0')).join('')
    } catch {
      /* 落到下方 fallback */
    }
  }
  // 非安全上下文（http 局域网等）的兜底
  return 'b64:' + btoa(unescape(encodeURIComponent(pw)))
}

// ===== 单例状态 =====
const user = ref(null)
const loading = ref(true)
const error = ref('')
const mode = ref('cloud') // 'cloud' | 'local' 仅用于 UI 提示
const isLocalMode = computed(() => mode.value === 'local')

const isLoggedIn = computed(() => !!user.value)
const isAdmin = computed(() => user.value?.isAdmin ?? false)

// 带超时的请求：静态托管下 /api/* 可能 404，避免 initAuth 卡住
async function fetchWithTimeout(url, opts = {}, ms = 2500) {
  if (typeof AbortController === 'undefined') {
    return $fetch(url, opts)
  }
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), ms)
  try {
    return await $fetch(url, { ...opts, signal: ctrl.signal })
  } finally {
    clearTimeout(timer)
  }
}

// ===== 初始化：优先恢复云端登录，失败回退本地登录态 =====
async function initAuth() {
  loading.value = true
  error.value = ''

  // 1. 尝试云端 token
  const token = getToken()
  if (token) {
    try {
      const res = await fetchWithTimeout('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.success) {
        user.value = res.data.user
        mode.value = 'cloud'
        loading.value = false
        return
      }
    } catch {
      /* 云端不可用，继续走本地 */
    }
    removeToken()
  }

  // 2. 回退：本地登录态
  const local = getLocalUser()
  if (local) {
    user.value = local
    mode.value = 'local'
  }

  loading.value = false
}

// ===== 登录（云端优先，失败回退本地） =====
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
      mode.value = 'cloud'
      return true
    }
    // 后端明确返回错误（用户/密码错误）→ 不回退，避免混淆两套账号
    error.value = res.error || '登录失败'
    return false
  } catch {
    // 网络错误 / 无后端 → 回退本地账号
    return loginLocal(username, password)
  }
}

async function loginLocal(username, password) {
  const list = getLocalAccounts()
  const acc = list.find(a => a.username === username)
  if (!acc) {
    error.value = '本地没有该账号，请先注册（离线模式）'
    return false
  }
  const hash = await hashPassword(password)
  if (acc.password !== hash) {
    error.value = '密码错误'
    return false
  }
  const localUser = {
    username: acc.username,
    nickname: acc.nickname || acc.username,
    gender: acc.gender || null,
    isAdmin: false,
  }
  setLocalUser(localUser)
  user.value = localUser
  mode.value = 'local'
  return true
}

// ===== 注册（云端优先，失败回退本地） =====
async function register(username, password, nickname, gender) {
  error.value = ''
  try {
    const res = await $fetch('/api/auth/register', {
      method: 'POST',
      body: { username, password, nickname, gender },
    })
    if (res.success) {
      mode.value = 'cloud'
      return true
    }
    error.value = res.error || '注册失败'
    return false
  } catch {
    // 无后端 → 本地注册
    return registerLocal(username, password, nickname, gender)
  }
}

async function registerLocal(username, password, nickname, gender) {
  const list = getLocalAccounts()
  if (list.some(a => a.username === username)) {
    error.value = '该用户名已被注册（离线模式）'
    return false
  }
  const hash = await hashPassword(password)
  list.push({
    username,
    nickname: nickname || username,
    gender: gender || null,
    password: hash,
  })
  saveLocalAccounts(list)
  const localUser = {
    username,
    nickname: nickname || username,
    gender: gender || null,
    isAdmin: false,
  }
  setLocalUser(localUser)
  user.value = localUser
  mode.value = 'local'
  return true
}

// ===== 登出（同时清理云端与本地） =====
function logout() {
  removeToken()
  clearLocalUser()
  user.value = null
  error.value = ''
  mode.value = 'cloud'
}

export function useAuth() {
  return {
    user,
    loading,
    error,
    mode,
    isLocalMode,
    isLoggedIn,
    isAdmin,
    initAuth,
    login,
    register,
    logout,
  }
}

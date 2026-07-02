<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- 标题 -->
      <div class="auth-header">
        <div class="auth-icon">💻</div>
        <h1 class="auth-title">千禧冲动</h1>
        <p class="auth-sub">登录 · 找回你的青春记忆</p>
      </div>

      <!-- 错误提示 -->
      <div v-if="errorMsg" class="auth-error">{{ errorMsg }}</div>

      <!-- 表单 -->
      <form class="auth-form" @submit.prevent="handleLogin">
        <div class="input-group">
          <span class="input-icon">👤</span>
          <input
            v-model="form.username"
            class="auth-input"
            placeholder="输入你的用户名"
            maxlength="20"
            autocomplete="username"
            required
          />
        </div>
        <div class="input-group">
          <span class="input-icon">🔒</span>
          <input
            v-model="form.password"
            class="auth-input"
            :type="showPassword ? 'text' : 'password'"
            placeholder="输入密码"
            maxlength="32"
            autocomplete="current-password"
            required
          />
          <span class="eye-toggle" @click="showPassword = !showPassword" :title="showPassword ? '隐藏密码' : '显示密码'">
            {{ showPassword ? '🙈' : '👁️' }}
          </span>
        </div>
        <button type="submit" class="auth-btn" :disabled="submitting">
          <span v-if="submitting">⏳</span>
          <span v-else>🔓</span>
          登录 · 进入回忆
        </button>
      </form>

      <!-- 安全提示 -->
      <div class="auth-security">
        🔐 密码经 bcrypt 加密存储，安全可靠
      </div>

      <!-- 跳转注册 -->
      <div class="auth-footer">
        还没有账号？
        <NuxtLink to="/register" class="auth-link">立即注册 →</NuxtLink>
      </div>

      <!-- 背景弹幕装饰 -->
      <div class="auth-danmaku-bg">
        <span class="dm-float" v-for="(t, i) in floatTexts" :key="i"
          :style="{ top: t.top + '%', animationDuration: t.dur + 's', animationDelay: t.delay + 's', color: t.color }"
        >{{ t.text }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useAuth } from '~/composables/useAuth'

const router = useRouter()

const { login, error, isLoggedIn, initAuth, loading } = useAuth()

const form = reactive({ username: '', password: '' })
const submitting = ref(false)
const errorMsg = ref('')
const showPassword = ref(false)

// 如果已登录则直接跳转
onMounted(async () => {
  await initAuth()
  if (isLoggedIn.value) {
    router.replace('/')
  }
})

// 监听全局错误
import { watch } from 'vue'
watch(error, (v) => {
  if (typeof v === 'string' && v) errorMsg.value = v
})

const handleLogin = async () => {
  if (submitting.value) return
  submitting.value = true
  errorMsg.value = ''
  const ok = await login(form.username, form.password)
  submitting.value = false
  if (ok) router.replace('/')
}

// 浮动文字装饰
const floatTexts = [
  { text: '📼', top: 10, dur: 18, delay: 0, color: 'rgba(255,215,0,0.03)' },
  { text: '🎮', top: 25, dur: 22, delay: 2, color: 'rgba(255,215,0,0.03)' },
  { text: '🏀', top: 40, dur: 16, delay: 4, color: 'rgba(255,215,0,0.03)' },
  { text: '🎵', top: 55, dur: 20, delay: 1, color: 'rgba(255,215,0,0.03)' },
  { text: '📮', top: 70, dur: 14, delay: 3, color: 'rgba(255,215,0,0.03)' },
  { text: '📱', top: 85, dur: 19, delay: 5, color: 'rgba(255,215,0,0.03)' },
]
</script>

<style scoped>
.auth-page {
  width: 100vw;
  min-height: 100vh;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.auth-card {
  width: 100%;
  max-width: 380px;
  background: linear-gradient(145deg, #2a1f16, #1a100a);
  border-radius: 32px;
  padding: 36px 28px 28px;
  box-shadow: 0 30px 80px rgba(0,0,0,0.8);
  border: 1px solid rgba(255,255,255,0.03);
  position: relative;
  overflow: hidden;
  animation: cardIn 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes cardIn {
  from { transform: translateY(40px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.auth-danmaku-bg {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  pointer-events: none;
  z-index: 0;
}
.dm-float {
  position: absolute;
  left: -10%;
  font-size: 32px;
  animation: dmScroll linear infinite;
  white-space: nowrap;
}
@keyframes dmScroll {
  0% { transform: translateX(-100px); }
  100% { transform: translateX(calc(100vw + 100px)); }
}
.auth-header {
  text-align: center;
  margin-bottom: 24px;
  position: relative;
  z-index: 1;
}
.auth-icon { font-size: 42px; margin-bottom: 6px; }
.auth-title {
  font-size: 28px;
  font-weight: 900;
  color: #ffd700;
  letter-spacing: 6px;
  margin: 0;
  text-shadow: 0 0 30px rgba(255,215,0,0.1);
}
.auth-sub {
  font-size: 13px;
  color: rgba(255,255,255,0.2);
  letter-spacing: 3px;
  margin: 8px 0 0;
}

.auth-error {
  background: rgba(255,80,80,0.08);
  border: 1px solid rgba(255,80,80,0.12);
  color: #ff6b6b;
  font-size: 13px;
  padding: 8px 14px;
  border-radius: 12px;
  margin-bottom: 16px;
  position: relative;
  z-index: 1;
  text-align: center;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  position: relative;
  z-index: 1;
}
.input-group {
  display: flex;
  align-items: center;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.04);
  border-radius: 14px;
  padding: 0 14px;
  transition: all 0.3s;
}
.input-group:focus-within {
  border-color: rgba(255,215,0,0.1);
  background: rgba(255,255,255,0.03);
}
.input-icon {
  font-size: 18px;
  margin-right: 10px;
  opacity: 0.2;
}
.auth-input {
  flex: 1;
  background: none;
  border: none;
  outline: none;
  color: #e8ddd0;
  font-size: 15px;
  padding: 14px 0;
  font-family: inherit;
  letter-spacing: 1px;
}
.auth-input::placeholder {
  color: rgba(255,255,255,0.08);
  letter-spacing: 1px;
}

/* 密码可见性切换 */
.eye-toggle {
  cursor: pointer;
  font-size: 16px;
  opacity: 0.2;
  transition: all 0.3s;
  flex-shrink: 0;
  user-select: none;
}
.eye-toggle:hover {
  opacity: 0.6;
}
.eye-toggle:active {
  transform: scale(0.85);
}

.auth-btn {
  background: linear-gradient(135deg, rgba(255,215,0,0.08), rgba(255,215,0,0.02));
  border: 1px solid rgba(255,215,0,0.08);
  color: #ffd700;
  padding: 12px 20px;
  border-radius: 16px;
  font-size: 15px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
  letter-spacing: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.auth-btn:hover {
  background: rgba(255,215,0,0.12);
  border-color: rgba(255,215,0,0.15);
  box-shadow: 0 4px 30px rgba(255,215,0,0.04);
}
.auth-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.auth-security {
  text-align: center;
  font-size: 11px;
  color: rgba(255,255,255,0.06);
  margin-top: 14px;
  position: relative;
  z-index: 1;
  letter-spacing: 1px;
}

.auth-footer {
  text-align: center;
  margin-top: 20px;
  font-size: 13px;
  color: rgba(255,255,255,0.15);
  position: relative;
  z-index: 1;
}
.auth-link {
  color: #ffd700;
  text-decoration: none;
  opacity: 0.6;
  transition: all 0.3s;
  letter-spacing: 1px;
}
.auth-link:hover {
  opacity: 1;
  text-shadow: 0 0 10px rgba(255,215,0,0.2);
}
</style>

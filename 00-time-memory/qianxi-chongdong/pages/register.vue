<template>
  <div class="auth-page">
    <div class="auth-card">
      <!-- 标题 -->
      <div class="auth-header">
        <div class="auth-icon">📝</div>
        <h1 class="auth-title">注册 · 加入回忆</h1>
        <p class="auth-sub">用一个名字，开启属于你的青春之旅</p>
      </div>

      <!-- 引导语 -->
      <div class="auth-hint">
        💡 用你记忆中最深刻的那个同学的名字吧 🏫
      </div>

      <!-- 成功提示 -->
      <div v-if="message" class="auth-success">{{ message }}</div>
      <!-- 错误提示 -->
      <div v-if="errorMsg" class="auth-error">{{ errorMsg }}</div>

      <!-- 表单 -->
      <form class="auth-form" @submit.prevent="handleRegister">
        <div class="input-group">
          <span class="input-icon">👤</span>
          <input
            v-model="form.username"
            class="auth-input"
            placeholder="起一个用户名（2~20 个字符）"
            maxlength="20"
            autocomplete="username"
            required
          />
        </div>
        <div class="input-group">
          <span class="input-icon">🏷️</span>
          <input
            v-model="form.nickname"
            class="auth-input"
            placeholder="你的同学名（选填，不填则用用户名）"
            maxlength="20"
          />
        </div>
        <div class="input-group">
          <span class="input-icon">🔒</span>
          <input
            v-model="form.password"
            class="auth-input"
            :type="showPassword ? 'text' : 'password'"
            placeholder="设置密码（至少 4 位）"
            maxlength="32"
            autocomplete="new-password"
            required
          />
          <span class="eye-toggle" @click="showPassword = !showPassword" :title="showPassword ? '隐藏密码' : '显示密码'">
            {{ showPassword ? '🙈' : '👁️' }}
          </span>
        </div>
        <div class="input-group">
          <span class="input-icon">🔒</span>
          <input
            v-model="form.confirmPassword"
            class="auth-input"
            :type="showConfirmPwd ? 'text' : 'password'"
            placeholder="再次输入密码"
            maxlength="32"
            autocomplete="new-password"
            required
          />
          <span class="eye-toggle" @click="showConfirmPwd = !showConfirmPwd" :title="showConfirmPwd ? '隐藏密码' : '显示密码'">
            {{ showConfirmPwd ? '🙈' : '👁️' }}
          </span>
        </div>
        <!-- 性别选择 -->
        <div class="gender-select-group">
          <span class="input-icon">♂♀</span>
          <div class="gender-options">
            <label class="gender-option" :class="{ active: form.gender === 'male' }">
              <input type="radio" value="male" v-model="form.gender" />
              <span class="gender-label">👦 男生</span>
            </label>
            <label class="gender-option" :class="{ active: form.gender === 'female' }">
              <input type="radio" value="female" v-model="form.gender" />
              <span class="gender-label">👧 女生</span>
            </label>
          </div>
        </div>
        <button type="submit" class="auth-btn" :disabled="submitting">
          <span v-if="submitting">⏳</span>
          <span v-else>✨</span>
          注册 · 开始千禧之旅
        </button>
      </form>

      <div class="auth-note">
        🔐 密码经 bcrypt 加密存储 · 用户名将作为你的身份标识
      </div>

      <div class="auth-footer">
        已有账号？
        <NuxtLink to="/login" class="auth-link">去登录 →</NuxtLink>
      </div>

      <!-- 背景弹幕装饰 -->
      <div class="auth-danmaku-bg">
        <span class="dm-float" v-for="(t, i) in floatTexts" :key="i"
          :style="{ top: t.top + '%', animationDuration: t.dur + 's', animationDelay: t.delay + 's' }"
        >{{ t.text }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useAuth } from '~/composables/useAuth'

const router = useRouter()

const { register, error, isLoggedIn, initAuth, loading } = useAuth()

const form = reactive({
  username: '',
  nickname: '',
  password: '',
  confirmPassword: '',
  gender: '',
})
const submitting = ref(false)
const errorMsg = ref('')
const message = ref('')
const showPassword = ref(false)
const showConfirmPwd = ref(false)

watch(error, (v) => {
  if (typeof v === 'string' && v) errorMsg.value = v
})

const handleRegister = async () => {
  if (submitting.value) return

  // 前置校验
  if (!form.username.trim()) { errorMsg.value = '请输入用户名'; return }
  if (form.username.length < 2) { errorMsg.value = '用户名至少 2 个字符'; return }
  if (!form.password) { errorMsg.value = '请输入密码'; return }
  if (form.password.length < 4) { errorMsg.value = '密码至少 4 位'; return }
  if (form.password !== form.confirmPassword) { errorMsg.value = '两次密码不一致'; return }

  submitting.value = true
  errorMsg.value = ''
  message.value = ''

  try {
    const ok = await register(
      form.username.trim(),
      form.password,
      form.nickname.trim() || form.username.trim(),
      form.gender || null  //性别字段传递到后端
    )
    submitting.value = false

    if (ok) {
      message.value = '注册成功，正在跳转到登录页 ✨'
      setTimeout(() => router.replace('/login'), 1200)
    } else {
      // register() 内部已通过 error ref 设置了 errorMsg，这里确保显示
      if (!errorMsg.value && typeof error.value === 'string') {
        errorMsg.value = error.value
      }
    }
  } catch (e) {
    submitting.value = false
    console.error('[register] 注册请求异常:', e)
    const errMsg = e?.data?.error || e?.message || '注册失败，请检查网络后重试'
    errorMsg.value = typeof errMsg === 'string' ? errMsg : '注册失败，请稍后再试'
  }
}

// 浮动文字装饰
const floatTexts = [
  { text: '📼', top: 8, dur: 20, delay: 0 },
  { text: '🎒', top: 22, dur: 24, delay: 2 },
  { text: '📝', top: 38, dur: 18, delay: 4 },
  { text: '✏️', top: 52, dur: 22, delay: 1 },
  { text: '📐', top: 65, dur: 16, delay: 3 },
  { text: '🎨', top: 80, dur: 20, delay: 5 },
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
  max-width: 400px;
  background: linear-gradient(145deg, #2a1f16, #1a100a);
  border-radius: 32px;
  padding: 32px 28px 28px;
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
  font-size: 28px;
  animation: dmScroll linear infinite;
  white-space: nowrap;
  opacity: 0.04;
}
@keyframes dmScroll {
  0% { transform: translateX(-100px); }
  100% { transform: translateX(calc(100vw + 100px)); }
}
.auth-header {
  text-align: center;
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
}
.auth-icon { font-size: 38px; margin-bottom: 4px; }
.auth-title {
  font-size: 24px;
  font-weight: 900;
  color: #ffd700;
  letter-spacing: 4px;
  margin: 0;
  text-shadow: 0 0 30px rgba(255,215,0,0.1);
}
.auth-sub {
  font-size: 12px;
  color: rgba(255,255,255,0.2);
  letter-spacing: 2px;
  margin: 6px 0 0;
}

.auth-hint {
  background: rgba(255,215,0,0.03);
  border: 1px solid rgba(255,215,0,0.06);
  border-radius: 12px;
  padding: 8px 12px;
  font-size: 12px;
  color: rgba(255,215,0,0.3);
  text-align: center;
  margin-bottom: 16px;
  position: relative;
  z-index: 1;
  letter-spacing: 1px;
}

.auth-success {
  background: rgba(78,205,196,0.08);
  border: 1px solid rgba(78,205,196,0.12);
  color: #4ecdc4;
  font-size: 13px;
  padding: 8px 14px;
  border-radius: 12px;
  margin-bottom: 14px;
  position: relative;
  z-index: 1;
  text-align: center;
}
.auth-error {
  background: rgba(255,80,80,0.08);
  border: 1px solid rgba(255,80,80,0.12);
  color: #ff6b6b;
  font-size: 13px;
  padding: 8px 14px;
  border-radius: 12px;
  margin-bottom: 14px;
  position: relative;
  z-index: 1;
  text-align: center;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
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
  font-size: 16px;
  margin-right: 10px;
  opacity: 0.2;
}
.auth-input {
  flex: 1;
  background: none;
  border: none;
  outline: none;
  color: #e8ddd0;
  font-size: 14px;
  padding: 13px 0;
  font-family: inherit;
  letter-spacing: 1px;
}
.auth-input::placeholder {
  color: rgba(255,255,255,0.06);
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

/* ===== 性别选择 ===== */
.gender-select-group {
  display: flex;
  align-items: center;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.04);
  border-radius: 14px;
  padding: 4px 14px;
  transition: all 0.3s;
}
.gender-select-group:focus-within {
  border-color: rgba(255,215,0,0.1);
  background: rgba(255,255,255,0.03);
}
.gender-options {
  display: flex;
  gap: 10px;
  flex: 1;
  padding: 6px 0;
}
.gender-option {
  flex: 1;
  text-align: center;
  cursor: pointer;
  border-radius: 10px;
  padding: 8px 12px;
  border: 1px solid rgba(255,255,255,0.04);
  background: transparent;
  transition: all 0.3s;
}
.gender-option input[type="radio"] {
  display: none;
}
.gender-label {
  font-size: 13px;
  color: rgba(255,255,255,0.15);
  letter-spacing: 1px;
  transition: all 0.3s;
}
.gender-option.active {
  border-color: rgba(255,215,0,0.15);
  background: rgba(255,215,0,0.05);
}
.gender-option.active .gender-label {
  color: #ffd700;
}

.auth-btn {
  background: linear-gradient(135deg, rgba(255,215,0,0.08), rgba(255,215,0,0.02));
  border: 1px solid rgba(255,215,0,0.08);
  color: #ffd700;
  padding: 12px 20px;
  border-radius: 16px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
  letter-spacing: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 4px;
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

.auth-note {
  text-align: center;
  font-size: 10px;
  color: rgba(255,255,255,0.05);
  margin-top: 14px;
  position: relative;
  z-index: 1;
  letter-spacing: 1px;
}

.auth-footer {
  text-align: center;
  margin-top: 18px;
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

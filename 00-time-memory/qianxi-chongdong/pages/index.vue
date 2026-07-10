<template>
  <div class="scene-manager">
    <transition name="scene" mode="out-in">
      <KeepAlive v-if="currentScene < 6" :max="6">
        <SceneClassroom v-if="currentScene === 0" key="s0" ref="sceneRef0" @complete="onComplete(0)" @unlock="onUnlock(0)" />
        <second v-else-if="currentScene === 1" key="s1" ref="sceneRef1" @complete="onComplete(1)" @unlock="onUnlock(1)" />
        <ScenePCGame v-else-if="currentScene === 2" key="s2" ref="sceneRef2" @complete="onComplete(2)" @unlock="onUnlock(2)" />
        <SceneMP3 v-else-if="currentScene === 3" key="s3" ref="sceneRef3" @complete="onComplete(3)" @unlock="onUnlock(3)" />
        <SceneBasketball v-else-if="currentScene === 4" key="s4" ref="sceneRef4" @complete="onComplete(4)" @unlock="onUnlock(4)" @go-to-letter="goToScene(5)" />
        <Letter10years v-else-if="currentScene === 5" key="s5" ref="sceneRef5" @complete="onComplete(5)" @unlock="onUnlock(5)" @restart="restart" />
      </KeepAlive>
      <!-- 全部完成 -->
      <div v-else key="end" class="ending-screen">
        <div class="ending-content">
          <div class="ending-badge">🎉</div>
          <h1 class="ending-title">千禧回忆 · 全部解锁</h1>
          <p class="ending-desc">你已找回了 6 段属于 00 后的青春记忆</p>
          <div class="ending-trophies">
            <div class="trophy"><span>📼</span><span>磁带随身听</span></div>
            <div class="trophy"><span>📱</span><span>翻盖手机 · QQ空间</span></div>
            <div class="trophy"><span>💻</span><span>台式电脑 · 小游戏</span></div>
            <div class="trophy"><span>🎵</span><span>MP3播放器</span></div>
            <div class="trophy"><span>🏀</span><span>操场 · 篮球</span></div>
            <div class="trophy"><span>📮</span><span>给未来10年的信</span></div>
          </div>
          <button class="replay-btn" @click="restart">🔄 重新体验</button>
        </div>
      </div>
    </transition>

    <div class="scene-indicator" v-if="currentScene < 6">
      <div v-for="(l, i) in labels" :key="i" class="indicator-item"
        :class="{ active: currentScene===i, done: completed[i], locked: !canGo(i), unlocked: canGo(i) && !completed[i] && currentScene !== i }"
        @click="handleSceneClick(i)">
        <div class="indicator-dot">
          <span v-if="completed[i]" class="check">✓</span>
          <span v-else class="icon">{{ l.icon }}</span>
        </div>
        <span class="text">{{ l.text }}</span>
      </div>
      <div v-if="allDone" class="indicator-item summary-btn" @click="currentScene = 6">
        <div class="indicator-dot">🏆</div>
        <span class="text">总结</span>
      </div>
    </div>

    <!-- 音乐控制按钮 + 重置按钮 + 刷新按钮 -->
    <div class="top-left-bar">
      <div v-if="showLyric" class="music-toggle" @click="globalToggle" :title="showLyric ? '暂停背景音乐' : '播放背景音乐'">
        <span class="mode-icon">{{ showLyric ? '🔊' : '🔇' }}</span>
        <span class="mode-label">{{ showLyric ? '暂停' : '播放' }}</span>
      </div>
      <button v-if="currentScene < 6" class="global-reset-btn" @click="resetCurrentScene" title="重置当前场景">
        <span class="mode-icon">🔄</span>
        <span class="mode-label">重置</span>
      </button>
      <button v-if="isPwaStandalone" class="global-refresh-btn" @click="refreshApp" title="刷新页面（PWA 应用专用）">
        <span class="mode-icon">⟳</span>
        <span class="mode-label">刷新</span>
      </button>
    </div>

    <!-- 当前用户 -->
    <div class="user-badge" v-if="authUser" @click="showUserMenu = !showUserMenu">
      <span class="user-avatar-mini">👤</span>
      <span class="user-name-mini">{{ authUser.nickname || authUser.username }}</span>
      <span class="user-arrow" :class="{ 'arrow-up': showUserMenu }">▾</span>
      <!-- 用户菜单弹窗 -->
      <div v-if="showUserMenu" class="user-menu" @click.stop>
        <div class="user-menu-header">
          <span class="user-menu-icon">👤</span>
          <span>{{ authUser.nickname || authUser.username }}</span>
          <span v-if="authUser.isAdmin" class="admin-badge">⚙️ 管理</span>
        </div>
        <div class="user-menu-body">
          <div class="user-menu-item" @click="showUserMenu = false; handleLogout()">
            <span>🚪</span>
            <span>退出登录</span>
          </div>
        </div>
      </div>
    </div>

  <!-- 管理员测试模式开关 -->
  <div v-if="isAdmin" class="mode-toggle test-toggle" :class="{ 'test-active': testModeOverride }" @click="testModeOverride = !testModeOverride" :title="testModeOverride ? '测试模式：所有场景自由切换' : '顺序解锁：需一关一关过'">
    <span class="mode-icon">{{ testModeOverride ? '🔓' : '🔒' }}</span>
    <span class="mode-label">{{ testModeOverride ? '测试中' : '顺序解锁' }}</span>
  </div>

  <!-- ===== 提示按钮（仅非管理员显示） ===== -->
  <div v-if="!isAdmin && currentScene < 6" class="hint-fab" @click="openHintPanel(currentScene)" title="提示">
    <span class="hint-fab-icon">💡</span>
    <span class="hint-fab-count" v-if="hintTokens > 0">{{ hintTokens }}</span>
  </div>

  <!-- ===== 提示面板 ===== -->
  <MobileHintPanel
    :scene-index="hintSceneIndex"
    :visible="hintPanelVisible"
    @close="closeHintPanel"
    @use-hint="triggerHaptic(HAPTIC.LIGHT)"
  />

  <!-- ===== 触摸反馈波纹 ===== -->
  <div v-if="touchFeedback" class="touch-feedback"></div>

  <!-- ===== 场景过渡提示 ===== -->
  <transition name="fade">
    <div v-if="sceneTransition" class="scene-transition-hint">
      <div class="transition-icon">{{ sceneTransition.icon }}</div>
      <div class="transition-text">{{ sceneTransition.text }}</div>
    </div>
  </transition>

  <!-- 数据库状态指示器 -->
    <div class="db-status" :title="dbStatusText">
      <span class="db-dot" :class="dbMode"></span>
      <span class="db-label">{{ dbMode === 'mysql' ? 'DB' : '内存' }}</span>
    </div>

    <!-- 锁定场景提示 Toast -->
    <Transition name="toast">
      <div v-if="lockedToast.show" class="locked-toast">
        {{ lockedToast.text }}
      </div>
    </Transition>

    <!-- ===== 弹幕墙 + 未来信 ===== -->
    <div class="wall-btn" :class="{ 'wall-btn-disabled': wallOpen }" @click="!wallOpen && toggleWall()">
      <span>💬</span>
    </div>

    <div v-if="wallOpen" class="wall-overlay" @click.self="wallOpen = false">
      <div class="wall-panel">
        <div class="wall-header">
          <span>💬 回忆留言墙</span>
          <button class="wall-close" @click="wallOpen = false">✕</button>
        </div>
        <div class="wall-tabs">
          <button :class="{ active: wallTab === 'msg' }" @click="wallTab = 'msg'">📝 留言弹幕</button>
          <button :class="{ active: wallTab === 'letter' }" @click="wallTab = 'letter'">📮 未来信</button>
        </div>
        <div class="wall-body">
          <!-- 留言弹幕 -->
          <div v-if="wallTab === 'msg'" class="wall-list">
            <div v-if="wallMessages.length === 0" class="wall-empty">还没有留言，去 QQ 空间留言板留言吧~</div>
            <div v-for="(m, i) in wallMessages" :key="i" class="wall-item msg-item">
              <span class="wall-avatar">{{ m.user_name?.slice(0,1) || '👤' }}</span>
              <div class="wall-content">
                <span class="wall-name">{{ m.user_name }}</span>
                <span class="wall-text">{{ m.message }}</span>
                <span class="wall-time">{{ formatWallTime(m.created_at) }}</span>
              </div>
            </div>
          </div>
          <!-- 未来信 -->
          <div v-if="wallTab === 'letter'" class="wall-list">
            <div v-if="wallLetters.length === 0" class="wall-empty">还没有人写过信，去给十年后的自己写一封吧~</div>
            <div v-for="(l, i) in wallLetters" :key="i" class="wall-item letter-item">
              <span class="wall-avatar">📮</span>
              <div class="wall-content">
                <span class="wall-name">{{ l.user_name }} · 写给 {{ l.target_year }} 年后</span>
                <span class="wall-text letter-text">{{ l.content }}</span>
                <span class="wall-time">{{ formatWallTime(l.created_at) }}</span>
              </div>
            </div>
          </div>
        </div>
        <!-- 留言输入框 -->
        <div v-if="wallTab === 'msg'" class="wall-input-row">
          <input
            v-model="msgInput"
            class="wall-input"
            placeholder="写下你的 00 后回忆..."
            maxlength="120"
            @keyup.enter="sendMessage"
          />
          <button
            class="wall-send-btn"
            :disabled="!msgInput.trim() || msgSending"
            @click="sendMessage"
          >{{ msgSending ? '...' : '发送' }}</button>
        </div>
        <div class="wall-footer">{{ wallMessages.length }} 条留言 · {{ wallLetters.length }} 封信
          <NuxtLink to="/wall" class="wall-fullscreen-link">全屏弹幕 →</NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useAudioPlayer } from '~/composables/useAudioPlayer'
import { useAuth } from '~/composables/useAuth'
import { useAutoSave } from '~/composables/useAutoSave'
import { useHintSystem } from '~/composables/useHintSystem'
import { useMobileSettings } from '~/composables/useMobileSettings'
import { triggerHaptic, HAPTIC } from '~/composables/useTouchControls'

const { isPlaying: showLyric, togglePlay: globalToggle } = useAudioPlayer()
const { user: authUser, isLoggedIn, isAdmin, logout } = useAuth()
const { onSceneUnlock, restore } = useAutoSave()
const { tokens: hintTokens, useHint, getCurrentHint, showHint: hintVisible, addTokens } = useHintSystem()
const { setupAutoPause } = useMobileSettings()

// ===== 数据库状态 =====
const showUserMenu = ref(false)
const dbMode = ref('checking')
const dbStatusText = computed(() => {
  if (dbMode.value === 'mysql') return 'MySQL 数据库已连接'
  if (dbMode.value === 'memory') return '内存存储模式（数据重启后丢失）'
  return '正在检测数据库...'
})

// ===== PWA Standalone 检测（仅 PWA 模式下显示刷新按钮） =====
const isPwaStandalone = ref(false)
let pwaWatcherCleanup = null

function checkPwaMode() {
  // 1. CSS display-mode: standalone / fullscreen（桌面 PWA + Android PWA）
  if (typeof matchMedia !== 'undefined') {
    if (matchMedia('(display-mode: standalone)').matches ||
        matchMedia('(display-mode: fullscreen)').matches) {
      isPwaStandalone.value = true
      return
    }
  }
  // 2. iOS Safari "添加到主屏幕"（navigator.standalone）
  if (typeof navigator !== 'undefined' && navigator.standalone) {
    isPwaStandalone.value = true
    return
  }
  // 3. 普通浏览器访问 → 不显示
  isPwaStandalone.value = false
}

function startPwaModeWatcher() {
  if (typeof matchMedia === 'undefined') return
  const standaloneQuery = matchMedia('(display-mode: standalone)')
  const fullscreenQuery = matchMedia('(display-mode: fullscreen)')
  const handler = () => checkPwaMode()
  standaloneQuery.addEventListener('change', handler)
  fullscreenQuery.addEventListener('change', handler)
  pwaWatcherCleanup = () => {
    standaloneQuery.removeEventListener('change', handler)
    fullscreenQuery.removeEventListener('change', handler)
  }
}

// ===== 提示面板 =====
const hintSceneIndex = ref(0)
const hintPanelVisible = ref(false)

function openHintPanel(sceneIndex) {
  hintSceneIndex.value = sceneIndex
  hintPanelVisible.value = true
}

function closeHintPanel() {
  hintPanelVisible.value = false
}

// ===== 触摸反馈 =====
// 全局触摸操作反馈
const touchFeedback = ref(false)
let feedbackTimer = null

function onGlobalTouch() {
  touchFeedback.value = true
  clearTimeout(feedbackTimer)
  feedbackTimer = setTimeout(() => { touchFeedback.value = false }, 300)
}

// ===== 场景过渡提示 =====
const sceneTransition = ref(null)



const checkDbHealth = async () => {
  try {
    const res = await $fetch('/api/health')
    dbMode.value = res.data?.dbMode || 'memory'
  } catch (e) {
    dbMode.value = 'memory'
    console.warn('⚠️ 数据库健康检查失败:', e.message)
  }
}

// ===== 弹幕墙 + 未来信 =====
const wallOpen = ref(false)
const wallTab = ref('msg')
const wallMessages = ref([])
const wallLetters = ref([])
const msgInput = ref('')
const msgSending = ref(false)

const sendMessage = async () => {
  const text = msgInput.value.trim()
  if (!text || msgSending.value) return
  msgSending.value = true
  try {
    const userName = authUser.value?.nickname || authUser.value?.username || '匿名同学'
    await $fetch('/api/messages', {
      method: 'POST',
      body: { userName, message: text }
    })
    msgInput.value = ''
    // 刷新留言列表
    const msgRes = await $fetch('/api/messages')
    wallMessages.value = msgRes.data || []
    triggerHaptic(HAPTIC.LIGHT)
  } catch (e) {
    console.warn('发送留言失败:', e.message)
  } finally {
    msgSending.value = false
  }
}

const toggleWall = async () => {
  wallOpen.value = !wallOpen.value
  if (wallOpen.value) {
    try {
      const [msgRes, letterRes] = await Promise.all([
        $fetch('/api/messages'),
        $fetch('/api/future-letters'),
      ])
      wallMessages.value = msgRes.data || []
      wallLetters.value = letterRes.data || []
    } catch (e) {
      console.warn('加载留言/信件失败:', e.message)
    }
  }
}

const formatWallTime = (t) => {
  if (!t) return ''
  const d = new Date(t)
  return `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`
}

const labels = [
  { icon: '📻', text: '三年（1）班' },
  { icon: '📱', text: 'QQ空间' },
  { icon: '💻', text: '小游戏' },
  { icon: '🎵', text: 'MP3' },
  { icon: '🏀', text: '篮球' },
  { icon: '📮', text: '信件' },
]

const TOTAL = 6
const currentScene = ref(0)
const completed = ref(Array(TOTAL).fill(false))

// ===== 场景组件引用（用于全局重置） =====
const sceneRef0 = ref(null)
const sceneRef1 = ref(null)
const sceneRef2 = ref(null)
const sceneRef3 = ref(null)
const sceneRef4 = ref(null)
const sceneRef5 = ref(null)

const sceneRefs = computed(() => [
  sceneRef0.value, sceneRef1.value, sceneRef2.value,
  sceneRef3.value, sceneRef4.value, sceneRef5.value,
])

// 各场景的 reset 方法名映射
const resetMethodMap = [
  'resetPuzzle',       // 0: SceneClassroom
  'resetPhonePuzzle',  // 1: second (翻盖手机)
  'resetPcPuzzle',     // 2: ScenePCGame
  'resetPuzzle',       // 3: SceneMP3
  'resetPuzzle',       // 4: SceneBasketball
  'resetPuzzle',       // 5: Letter10years
]

const resetCurrentScene = () => {
  const idx = currentScene.value
  if (idx >= TOTAL) return
  const comp = sceneRefs.value[idx]
  const method = resetMethodMap[idx]
  if (comp && typeof comp[method] === 'function') {
    comp[method]()
    triggerHaptic(HAPTIC.LIGHT)
  }
}

// 刷新整个 PWA 应用（强制重新加载，刷新前自动保存进度）
const refreshApp = async () => {
  triggerHaptic(HAPTIC.MEDIUM)
  // 刷新前保存当前进度到后端
  try {
    await $fetch('/api/progress', {
      method: 'POST',
      body: {
        userId: userId.value,
        level: currentScene.value + 1,
        unlockedItem: currentScene.value,
      }
    })
  } catch (_) { /* 忽略保存失败 */ }
  window.location.reload()
}

// 恢复到刚进入页面的初始状态：回到场景0 + 清除所有完成记录 + 重置场景内交互
const resetAll = () => {
  completed.value = Array(TOTAL).fill(false)
  currentScene.value = 0
  // 重置回到场景0后的交互状态
  const comp = sceneRef0.value
  const method = resetMethodMap[0]
  if (comp && typeof comp[method] === 'function') {
    comp[method]()
  }
  triggerHaptic(HAPTIC.LIGHT)
}

// 测试模式开关：只有管理员可手动开启，开启后所有场景自由切换
// 普通用户始终顺序解锁
const testModeOverride = ref(false)
const testMode = computed(() => isAdmin.value && testModeOverride.value)

// ===== 用户标识（来自登录认证） =====
const userId = computed(() => {
  if (authUser.value) {
    return authUser.value.username
  }
  // 兜底：未登录时用随机 ID（正常情况下不会发生，因为有路由守卫）
  if (import.meta.client) {
    let id = localStorage.getItem('qianxi_user_id')
    if (!id) {
      id = 'user_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36)
      localStorage.setItem('qianxi_user_id', id)
    }
    return id
  }
  return 'default_user'
})

// ===== 加载进度 =====
const loadProgress = async () => {
  try {
    const res = await $fetch('/api/progress', { query: { userId: userId.value } })
    if (res.success && res.data) {
      const { currentLevel, unlockedItems } = res.data
      // 恢复已完成的场景（based on unlockedItems）
      if (unlockedItems && unlockedItems.length > 0) {
        for (let i = 0; i < unlockedItems.length && i < TOTAL; i++) {
          completed.value[i] = true
        }
      }
    }
  } catch (e) {
    console.warn('⚠️ 加载进度失败（后端未启动或无数据库）:', e.message)
  }
}

// ===== 保存进度 =====
const saveProgress = async (sceneIndex) => {
  try {
    await $fetch('/api/progress', {
      method: 'POST',
      body: {
        userId: userId.value,
        level: sceneIndex + 2,  // 下一个关卡
        unlockedItem: sceneIndex
      }
    })
  } catch (e) {
    console.warn('⚠️ 保存进度失败:', e.message)
  }
}

// ===== 场景完成 & 解锁 =====
const onComplete = (i) => {
  completed.value[i] = true
  saveProgress(i)
  triggerHaptic(HAPTIC.SUCCESS)
  // 通关后自动切换到下一场景（跳过已通关占位页）
  if (i + 1 < TOTAL) {
    setTimeout(() => { currentScene.value = i + 1 }, 800)
  } else {
    setTimeout(() => { currentScene.value = TOTAL }, 800)
  }
}

const onUnlock = (i) => {
  // 解锁事件：尝试自动存档 + 奖励提示币
  saveProgress(i)
  onSceneUnlock(i, userId.value, completed.value)
  addTokens(1) // 解锁奖励 1 个提示币
}


const canGo = (i) => {
  if (testMode.value) return true  // 测试模式：所有页面可点
  // 正式模式：顺序解锁
  if (i === currentScene.value) return true
  if (completed.value[i]) return true
  if (i === 0) return true
  return completed.value[i - 1]
}

const goToScene = (i) => { currentScene.value = i }

// ===== 点击场景按钮（含锁定提示） =====
const lockedToast = ref({ show: false, text: '', timer: null })

const showLockedToast = (text) => {
  if (lockedToast.value.timer) clearTimeout(lockedToast.value.timer)
  lockedToast.value.show = true
  lockedToast.value.text = text
  lockedToast.value.timer = setTimeout(() => {
    lockedToast.value.show = false
  }, 2000)
}

const handleSceneClick = (i) => {
  if (canGo(i)) {
    goToScene(i)
  } else {
    // 顺序解锁提示
    const prevLabel = labels[i - 1]?.text || ''
    showLockedToast(`🔒 先完成「${prevLabel}」才能解锁哦~`)
    triggerHaptic(HAPTIC.LIGHT)
  }
}

const allDone = computed(() => completed.value.every(Boolean))
const restart = () => {
  // 重置所有已缓存的场景状态
  for (let i = 0; i < TOTAL; i++) {
    const comp = sceneRefs.value[i]
    const method = resetMethodMap[i]
    if (comp && typeof comp[method] === 'function') {
      comp[method]()
    }
  }
  completed.value = Array(TOTAL).fill(false)
  currentScene.value = 0
}

// ===== 退出登录 =====
const handleLogout = () => {
  showUserMenu.value = false
  logout()
  window.location.href = '/login'
}

// 点击外部关闭用户菜单
const closeUserMenu = (e) => {
  if (!e.target.closest('.user-badge')) {
    showUserMenu.value = false
  }
}

// ===== 页面挂载 =====
onMounted(() => {
  // userId.value 现在是 computed，不用手动赋值
  loadProgress()
  checkDbHealth()
  document.addEventListener('click', closeUserMenu)

  // 从自动存档恢复
  restore(userId.value).then(saved => {
    if (saved && saved.completed) {
      completed.value = saved.completed
    }
  })

  // 后台自动暂停
  setupAutoPause(
    () => { /* 暂停背景音乐等操作由场景自行处理 */ },
    () => {}
  )

  // PWA 模式检测（判断是否显示刷新按钮）
  checkPwaMode()
  startPwaModeWatcher()
})

onUnmounted(() => {
  document.removeEventListener('click', closeUserMenu)
  if (pwaWatcherCleanup) pwaWatcherCleanup()
})
</script>

<style>
.scene-enter-active,.scene-leave-active{transition:all .6s cubic-bezier(.55,0,.1,1)}
.scene-enter-from{opacity:0;transform:scale(.92) translateY(30px)}
.scene-leave-to{opacity:0;transform:scale(1.05) translateY(-20px)}

.scene-manager {
  min-height: 100vh;
  padding-bottom: 60px; /* 为全宽底部导航栏留出空间 */
}

/* 底部场景引导栏 — 固定在视口最底部 */
.scene-indicator{
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,.65);
  backdrop-filter: blur(20px);
  padding: 10px 20px;
  border-top: 1px solid rgba(255,255,255,.06);
  z-index: 999;
  box-shadow: 0 -4px 30px rgba(0,0,0,.4);
  transform: translateZ(0);          /* 强制 GPU 层，防止被场景 transform 动画影响 fixed 定位 */
  -webkit-transform: translateZ(0);
  will-change: transform;
}
.indicator-item{display:flex;align-items:center;gap:4px;padding:4px 10px;border-radius:30px;cursor:pointer;transition:all .3s;opacity:.35}
.indicator-item.unlocked{opacity:.8}
.indicator-item.active{opacity:1;background:rgba(255,215,0,.08)}
.indicator-item.done{opacity:.8}
.indicator-item.done .indicator-dot{border-color:rgba(78,205,196,.5);background:rgba(78,205,196,.12)}
.indicator-item.locked{opacity:.2;cursor:default;pointer-events:none}
.indicator-item.locked .indicator-dot{border-color:rgba(255,255,255,.06);background:rgba(255,255,255,.02)}
.indicator-item.unlocked .indicator-dot{border-color:rgba(255,255,255,.2);background:rgba(255,255,255,.08)}
.indicator-item:not(.locked):hover{opacity:.9;background:rgba(255,255,255,.04)}
.check{font-size:13px;font-weight:bold;color:#4ecdc4}
.indicator-dot{width:24px;height:24px;border-radius:50%;border:2px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);display:flex;align-items:center;justify-content:center;font-size:12px;transition:all .3s}
.indicator-item.active .indicator-dot{border-color:#ffd700;background:rgba(255,215,0,.12)}
.icon{line-height:1}.text{font-size:11px;color:rgba(255,255,255,.5);white-space:nowrap}
.indicator-item.active .text{color:#ffd700}
.summary-btn{opacity:.7;margin-left:2px}.summary-btn:hover{opacity:1}
.summary-btn .indicator-dot{border-color:#ffd700;background:rgba(255,215,0,.06);font-size:14px;animation:pulse 2s ease-in-out infinite}
@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.1)}}

.ending-screen{width:100vw;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#1a120e 0%,#0a0604 100%);font-family:'PingFang SC','Microsoft YaHei',sans-serif}
.ending-content{text-align:center;padding:20px;max-width:500px}
.ending-badge{font-size:72px;margin-bottom:12px;animation:bounce 1s cubic-bezier(.34,1.56,.64,1) infinite}
@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
.ending-title{font-size:28px;font-weight:900;color:#ffd700;text-shadow:0 0 40px rgba(255,215,0,.15);margin:0 0 10px;letter-spacing:3px}
.ending-desc{font-size:16px;color:rgba(255,255,255,.3);margin:0 0 30px}
.ending-trophies{display:flex;flex-direction:column;gap:10px;margin-bottom:32px}
.trophy{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.02);border:1px solid rgba(255,255,255,.03);padding:10px 20px;border-radius:16px;font-size:14px;color:rgba(255,255,255,.4);animation:slideIn .5s ease backwards}
.trophy:nth-child(1){animation-delay:.1s}.trophy:nth-child(2){animation-delay:.18s}
.trophy:nth-child(3){animation-delay:.26s}.trophy:nth-child(4){animation-delay:.34s}
.trophy:nth-child(5){animation-delay:.42s}.trophy:nth-child(6){animation-delay:.5s}
.trophy span:first-child{font-size:24px;width:36px;text-align:center}
@keyframes slideIn{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:translateX(0)}}
.replay-btn{background:linear-gradient(135deg,rgba(255,215,0,.08),rgba(255,215,0,.02));border:1px solid rgba(255,215,0,.12);color:#ffd700;padding:12px 40px;border-radius:30px;font-size:16px;cursor:pointer;transition:all .3s;letter-spacing:2px}
.replay-btn:hover{background:rgba(255,215,0,.12);border-color:rgba(255,215,0,.2);box-shadow:0 4px 30px rgba(255,215,0,.06)}

/* ===== 锁定场景提示 Toast ===== */
.locked-toast {
  position: fixed;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 3000;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 20px;
  padding: 10px 24px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 1px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  white-space: nowrap;
  animation: toastIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  pointer-events: none;
}
@keyframes toastIn {
  from { transform: translateX(-50%) scale(0.9) translateY(10px); opacity: 0; }
  to { transform: translateX(-50%) scale(1) translateY(0); opacity: 1; }
}
.toast-enter-active { transition: all 0.3s ease; }
.toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateX(-50%) translateY(10px); }

/* 音乐控制按钮 + 重置按钮容器 */
.top-left-bar {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 8px;
}

.music-toggle{
  display:flex;align-items:center;gap:6px;
  background:rgba(0,0,0,.5);backdrop-filter:blur(12px);
  padding:5px 12px;border-radius:20px;
  border:1px solid rgba(255,255,255,.06);cursor:pointer;
  transition:all .3s;user-select:none
}
.music-toggle:hover{background:rgba(0,0,0,.7)}

/* 全局重置按钮 — 与音乐按钮一致的圆角矩形风格（金色） */
.global-reset-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(12px);
  padding: 5px 12px;
  border-radius: 20px;
  border: 1px solid rgba(255, 215, 0, 0.1);
  color: rgba(255, 215, 0, 0.45);
  cursor: pointer;
  transition: all 0.3s;
  user-select: none;
}
.global-reset-btn:hover {
  background: rgba(255, 215, 0, 0.08);
  border-color: rgba(255, 215, 0, 0.25);
  color: rgba(255, 215, 0, 0.7);
}
.global-reset-btn:active {
  transform: scale(0.94);
}

/* 全局刷新按钮 — 一致的胶囊风格，蓝色调与重置按钮区分 */
.global-refresh-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(12px);
  padding: 5px 12px;
  border-radius: 20px;
  border: 1px solid rgba(100, 180, 255, 0.1);
  color: rgba(100, 180, 255, 0.45);
  cursor: pointer;
  transition: all 0.3s;
  user-select: none;
  font-family: inherit;
}
.global-refresh-btn:hover {
  background: rgba(100, 180, 255, 0.08);
  border-color: rgba(100, 180, 255, 0.25);
  color: rgba(100, 180, 255, 0.7);
}
.global-refresh-btn:active {
  transform: scale(0.94);
}

/* 用户徽章 */
.user-badge{
  position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:1000;
  display:flex;align-items:center;gap:6px;
  background:rgba(0,0,0,.5);backdrop-filter:blur(12px);
  padding:4px 14px 4px 10px;border-radius:20px;
  border:1px solid rgba(255,255,255,.06);cursor:pointer;
  transition:all .3s;user-select:none;font-family:'PingFang SC','Microsoft YaHei',sans-serif;
}
.user-badge:hover{background:rgba(0,0,0,.7)}
.user-avatar-mini{font-size:16px}
.user-name-mini{font-size:12px;color:rgba(255,215,0,0.6);letter-spacing:1px;max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.user-arrow{font-size:10px;color:rgba(255,255,255,0.15);transition:transform .3s}
.user-arrow.arrow-up{transform:rotate(180deg)}
/* 用户菜单 */
.user-menu{
  position:absolute;top:calc(100% + 6px);left:50%;transform:translateX(-50%);
  min-width:140px;
  background:rgba(20,15,10,.95);backdrop-filter:blur(16px);
  border:1px solid rgba(255,255,255,.06);border-radius:14px;
  box-shadow:0 8px 30px rgba(0,0,0,.5);overflow:hidden;
  animation:menuIn .2s ease;z-index:1001;
}
@keyframes menuIn{from{opacity:0;transform:translateX(-50%) translateY(-6px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
.user-menu-header{
  display:flex;align-items:center;gap:8px;
  padding:10px 14px;border-bottom:1px solid rgba(255,255,255,.04);
  font-size:13px;color:rgba(255,215,0,0.5);letter-spacing:1px;
}
.user-menu-icon{font-size:18px}
.admin-badge{font-size:10px;margin-left:auto;color:rgba(255,215,0,0.3);letter-spacing:0}
.user-menu-body{padding:4px 0}
.user-menu-item{
  display:flex;align-items:center;gap:8px;
  padding:8px 14px;cursor:pointer;font-size:12px;
  color:rgba(255,255,255,.3);transition:all .15s;letter-spacing:1px;
}
.user-menu-item:hover{background:rgba(255,80,80,.08);color:#ff6b6b}


/* 模式切换按钮 */
.mode-toggle{
  position:fixed;top:16px;right:16px;z-index:1000;
  display:flex;align-items:center;gap:6px;
  background:rgba(0,0,0,.5);backdrop-filter:blur(12px);
  padding:5px 12px;border-radius:20px;
  border:1px solid rgba(255,255,255,.06);cursor:pointer;
  transition:all .3s;user-select:none
}
.mode-toggle:hover{background:rgba(0,0,0,.7)}
.mode-toggle.test-toggle{cursor:pointer;border-color:rgba(255,255,255,.06);transition:all .3s}
.mode-toggle.test-toggle:hover{background:rgba(0,0,0,.7);border-color:rgba(255,255,255,.1)}
.mode-toggle.test-active{border-color:rgba(255,215,0,.15)!important;background:rgba(255,215,0,.04)!important}
.mode-toggle.test-active .mode-label{color:rgba(255,215,0,0.5)}
.mode-icon{font-size:14px}
.mode-label{font-size:11px;color:rgba(255,255,255,.5);white-space:nowrap}

/* ===== 弹幕墙按钮 ===== */
.wall-btn{position:fixed;top:56px;right:16px;z-index:1000;width:34px;height:34px;background:rgba(0,0,0,.5);backdrop-filter:blur(12px);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;border:1px solid rgba(255,255,255,.06);font-size:16px;transition:all .3s}
.wall-btn:hover{background:rgba(0,0,0,.7);transform:scale(1.08)}
.wall-btn-disabled{opacity:0.3;cursor:not-allowed;pointer-events:none;transform:scale(0.9)}
.wall-btn-disabled:hover{transform:scale(0.9);background:rgba(0,0,0,.5)}
/* 弹幕墙面板 */
.wall-overlay{position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,.7);backdrop-filter:blur(8px);z-index:2000;display:flex;align-items:center;justify-content:center;animation:fadeIn .3s ease}
.wall-panel{width:90%;max-width:400px;max-height:70vh;background:linear-gradient(145deg,#2a1f16,#1a100a);border-radius:24px;border:1px solid rgba(255,255,255,.06);display:flex;flex-direction:column;overflow:hidden}
.wall-header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid rgba(255,255,255,.04);color:#ffd700;font-size:16px;font-weight:700;letter-spacing:2px}
.wall-close{background:none;border:none;color:rgba(255,255,255,.3);font-size:20px;cursor:pointer;padding:4px 8px}
.wall-tabs{display:flex;gap:4px;padding:8px 16px;border-bottom:1px solid rgba(255,255,255,.03)}
.wall-tabs button{flex:1;background:none;border:1px solid rgba(255,255,255,.04);color:rgba(255,255,255,.2);padding:8px;border-radius:12px;font-size:13px;cursor:pointer;transition:all .3s;font-family:inherit}
.wall-tabs button.active{color:#ffd700;border-color:rgba(255,215,0,.15);background:rgba(255,215,0,.04)}
.wall-body{flex:1;overflow-y:auto;padding:8px 16px 16px}
.wall-body::-webkit-scrollbar{width:3px}
.wall-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.05);border-radius:4px}
.wall-list{display:flex;flex-direction:column;gap:8px}
.wall-empty{text-align:center;color:rgba(255,255,255,.1);font-size:13px;padding:30px 0}
.wall-item{display:flex;gap:10px;background:rgba(255,255,255,.02);border-radius:12px;padding:10px 12px;border:1px solid rgba(255,255,255,.02)}
.wall-avatar{width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.04);display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0}
.wall-content{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.wall-name{font-size:11px;color:rgba(255,255,255,.15)}
.wall-text{font-size:13px;color:rgba(255,255,255,.35);line-height:1.5;word-break:break-all}
.wall-text.letter-text{font-style:italic;color:rgba(255,215,0,.25)}
/* 留言输入行 */
.wall-input-row{display:flex;gap:8px;padding:8px 16px 12px;border-top:1px solid rgba(255,255,255,.03)}
.wall-input{flex:1;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:20px;padding:8px 14px;color:rgba(255,255,255,.6);font-size:13px;outline:none;transition:all .3s;font-family:inherit}
.wall-input:focus{border-color:rgba(255,215,0,.2);background:rgba(255,255,255,.06)}
.wall-input::placeholder{color:rgba(255,255,255,.1)}
.wall-send-btn{background:rgba(255,215,0,.08);border:1px solid rgba(255,215,0,.15);color:#ffd700;padding:8px 16px;border-radius:20px;font-size:13px;cursor:pointer;transition:all .3s;font-family:inherit;white-space:nowrap}
.wall-send-btn:hover:not(:disabled){background:rgba(255,215,0,.15);border-color:rgba(255,215,0,.3)}
.wall-send-btn:disabled{opacity:.3;cursor:not-allowed}
.wall-time{font-size:10px;color:rgba(255,255,255,.06)}
.wall-footer{text-align:center;font-size:10px;color:rgba(255,255,255,.05);padding:8px;border-top:1px solid rgba(255,255,255,.02)}
.wall-fullscreen-link {
  display: inline-block;
  margin-left: 12px;
  color: rgba(255, 215, 0, 0.4);
  text-decoration: none;
  font-size: 11px;
  transition: all 0.3s;
  letter-spacing: 1px;
}
.wall-fullscreen-link:hover {
  color: #ffd700;
}

/* ===== 数据库状态指示器 ===== */
.db-status {
  position: fixed;
  top: 56px;
  left: 16px;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  padding: 4px 10px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.04);
  cursor: default;
  user-select: none;
  transition: all 0.3s;
}
.db-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.15);
  transition: all 0.3s;
}
.db-dot.mysql {
  background: #4ecdc4;
  box-shadow: 0 0 6px rgba(78, 205, 196, 0.3);
}
.db-dot.memory {
  background: #f0a040;
  box-shadow: 0 0 6px rgba(240, 160, 64, 0.3);
}
.db-dot.checking {
  background: rgba(255, 255, 255, 0.15);
  animation: pulse 1.5s ease-in-out infinite;
}
.db-label {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.25);
  white-space: nowrap;
}

@media(max-width:640px){
  .scene-manager {
    padding-bottom: 90px;
  }
  .scene-indicator{bottom:0;padding:6px 12px;flex-wrap:nowrap;overflow-x:auto}
  .indicator-item{padding:3px 6px}
  .text{display:none}
  .ending-title{font-size:22px}.ending-badge{font-size:56px}
  .wall-panel{max-height:80vh;border-radius:20px}
  .wall-btn{top:56px;right:12px}
  .db-status{top:56px;left:10px;padding:3px 8px;}
  .db-label{display:none}
  .user-badge{top:16px;left:auto;right:56px;transform:none;padding:3px 10px 3px 6px;max-width:120px}
  .user-name-mini{font-size:11px;max-width:60px}
  .user-menu{left:auto;right:0;transform:none;min-width:120px}
  @keyframes menuIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}

  /* 左上角按钮栏 */
  .top-left-bar {
    top: 12px;
    left: 10px;
    gap: 6px;
  }
  .music-toggle { padding: 4px 10px; }
  .global-reset-btn { padding: 4px 10px; }
  .scene-indicator {
    padding: 8px 14px;
  }
}

/* ===== 提示按钮（移动端悬浮） ===== */
.hint-fab {
  position: fixed;
  bottom: 100px;
  right: 16px;
  z-index: 999;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 215, 0, 0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.3s ease;
  -webkit-tap-highlight-color: transparent;
}
.hint-fab:hover {
  background: rgba(0, 0, 0, 0.7);
  transform: scale(1.08);
}
.hint-fab:active {
  transform: scale(0.92);
}
.hint-fab-icon {
  font-size: 20px;
  line-height: 1;
}
.hint-fab-count {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  background: #ffd700;
  color: #0a0604;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  box-shadow: 0 2px 8px rgba(255, 215, 0, 0.3);
}

/* ===== 触摸反馈波纹 ===== */
.touch-feedback {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 9999;
  background: radial-gradient(circle at var(--touch-x, 50%) var(--touch-y, 50%), rgba(255, 215, 0, 0.06) 0%, transparent 70%);
  animation: touchRipple 0.4s ease-out forwards;
}
@keyframes touchRipple {
  0% { opacity: 1; }
  100% { opacity: 0; }
}

/* ===== 场景过渡提示 ===== */
.scene-transition-hint {
  position: fixed;
  bottom: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 999;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  padding: 12px 24px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.04);
  animation: hintBounce 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.transition-icon { font-size: 24px; }
.transition-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.3);
  letter-spacing: 1px;
}
@keyframes hintBounce {
  0% { transform: translateX(-50%) scale(0.8); opacity: 0; }
  100% { transform: translateX(-50%) scale(1); opacity: 1; }
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

@media(max-width:640px){
  .hint-fab {
    bottom: 90px;
    width: 44px;
    height: 44px;
  }
  .hint-fab-icon { font-size: 18px; }
}
</style>

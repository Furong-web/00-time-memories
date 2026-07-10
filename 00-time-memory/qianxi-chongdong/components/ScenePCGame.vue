<template>
  <div class="pc-puzzle-container">
    <div class="ambient-bg"></div>

    <div class="puzzle-wrapper">
      <!-- ===== 标题 ===== -->
      <div class="puzzle-header">
        <span class="puzzle-icon">💻</span>
        <h2>台式电脑 · 开机</h2>
        <span class="puzzle-sub">{{ isUnlocked ? '🎮 游戏已启动' : '打开电脑 找回当年的小游戏' }}</span>
      </div>

      <!-- ===== 电脑主体 ===== -->
      <div class="pc-box">
        <!-- 显示器 -->
        <div class="monitor" :class="{ 'monitor-on': isPoweredOn, 'game-open': gameLaunched }">
          <div class="monitor-screen">
            <!-- 未开机 -->
            <div v-if="!isPoweredOn" class="screen-off">
              <span>🖥️</span>
              <span class="off-text">按下主机电源</span>
            </div>
            <!-- 开机中：Windows XP 启动画面 -->
            <div v-else-if="!isBootComplete" class="screen-booting">
              <div class="boot-logo">🪟 Windows XP</div>
              <div class="boot-loading-bar">
                <div class="boot-loading-fill" :style="{ width: bootProgress + '%' }"></div>
              </div>
              <div class="boot-text">正在启动...</div>
            </div>
            <!-- 已开机 -->
            <div v-else class="screen-on">
              <!-- XP 经典桌面壁纸（真实图片） -->
              <div class="xp-wallpaper"></div>

              <!-- 桌面图标 -->
              <div class="desktop-icons">
                <div class="desktop-icon" :class="{ 'icon-clicked': gameLaunched }">
                  <span class="icon-box">📁</span>
                  <span class="icon-label">我的电脑</span>
                </div>
                <div 
                  class="desktop-icon game-icon" 
                  :class="{ 'icon-clicked': gameLaunched }"
                  @click="launchGame"
                >
                  <span class="icon-box">🎮</span>
                  <span class="icon-label">小游戏.exe</span>
                </div>
              </div>

              <!-- 游戏窗口 -->
              <div v-if="gameLaunched && !winMinimized" class="game-screen-overlay" :class="{ 'overlay-full': winMaximized || gameExpanded }">
                <div class="game-window" :class="{ 'win-maximized': winMaximized }">
                  <div class="game-titlebar">
                    <span>🎮 森林冰火人 {{ gameLaunched && !resultShown ? '· 游戏中' : resultShown ? '· 已通关 ✓' : '' }}</span>
                    <span class="win-btns">
                      <button v-if="gameLaunched && !resultShown" class="win-btn win-done" @click="onGameComplete" title="手动标记通关">✓</button>
                      <button class="win-btn" @click="toggleFullscreen" title="全屏/退出">{{ isFullscreen ? '⛶' : '⛶' }}</button>
                      <button class="win-btn" @click="minimizeWin" title="最小化">—</button>
                      <button class="win-btn" @click="toggleMaximize" title="最大化/还原">{{ winMaximized ? '❐' : '□' }}</button>
                      <button class="win-btn win-close" @click="closeWin" title="关闭游戏">✕</button>
                    </span>
                  </div>
                  <div class="game-content game-content-game">
                    <!-- 未启动占位 -->
                    <div v-if="!gameLaunched" class="game-loading-placeholder">
                      <span>🎮</span>
                      <span>双击桌面"小游戏.exe"启动</span>
                    </div>
                    <!-- 游戏运行中 -->
                    <template v-else-if="gameLaunched && !resultShown">
                      <!-- 小视图：封面图片（未放大时显示） -->
                      <div v-if="!winMaximized" class="game-cover-screen">
                        <img src="/images/fireboy-watergirl.png" alt="森林冰火人" class="game-cover-img" />
                        <div class="game-cover-overlay" @click="expandGame">
                          <div class="game-click-hint">
                            <span class="click-icon">🔍</span>
                            <span>点击放大体验游戏</span>
                          </div>
                        </div>
                      </div>
                      <!-- 全屏模式顶部操作栏 -->
                      <div v-if="winMaximized" class="game-fullscreen-bar">
                        <span>🎮 森林冰火人 · 游戏中</span>
                        <div class="fullscreen-bar-btns">
                          <button class="game-restore-btn" @click="toggleFullscreen" title="浏览器全屏">{{ isFullscreen ? '⛶ 退出全屏' : '⛶ 全屏' }}</button>
                          <button class="game-restore-btn" @click="toggleMaximize">✕ 退出全屏</button>
                        </div>
                      </div>
                      <!-- 放大后：加载中 -->
                      <div v-if="winMaximized && iframeLoading && !iframeError" class="game-loading-placeholder">
                        <span>⏳</span>
                        <span>正在加载游戏...</span>
                        <span style="font-size:11px;color:rgba(255,255,255,0.08);margin-top:2px">如长时间未响应，可尝试下面方式 ↓</span>
                        <div class="game-error-actions">
                          <button class="game-error-btn primary" @click="openGameInNewTab">🔗 在新窗口打开游戏</button>
                        </div>
                      </div>
                      <!-- 放大后：加载失败 -->
                      <div v-if="winMaximized && iframeError" class="game-loading-placeholder game-error">
                        <span>⚠️</span>
                        <span>游戏加载失败（连接已重置）</span>
                        <span class="game-error-url">{{ gameUrl }}</span>
                        <div class="game-error-actions">
                          <button class="game-error-btn primary" @click="openGameInNewTab">🔗 在新窗口打开游戏</button>
                          <button class="game-error-btn" @click="retryGame">🔄 重新加载</button>
                        </div>
                      </div>
                      <!-- 悬浮关闭按钮（全屏/最大化时始终可见） -->
                      <div v-if="gameLaunched && !resultShown && (winMaximized || isFullscreen)" class="game-float-close" @click="closeWin" title="关闭游戏">
                        <span>✕</span>
                      </div>

                      <iframe
                        v-show="winMaximized && !iframeLoading && !iframeError"
                        ref="iframeRef"
                        :src="gameUrl"
                        class="game-iframe"
                        frameborder="0"
                        allowfullscreen
                        allow="autoplay; fullscreen"
                        @load="onIframeLoad"
                        @error="onIframeError"
                      ></iframe>
                      <!-- 底部操作栏（仅放大/全屏时显示） -->
                      <div v-if="winMaximized || isFullscreen" class="game-bottom-bar">
                        <button class="game-action-btn game-win-btn" @click="onGameComplete">
                          <span>✓</span> 通关成功
                        </button>
                        <button class="game-action-btn game-close-btn" @click="closeWin">
                          <span>✕</span> 关闭页面
                        </button>
                      </div>
                    </template>
                    <!-- 已通关占位 -->
                    <div v-else-if="resultShown" class="game-loading-placeholder">
                      <span>🎉</span>
                      <span>已通关！</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- XP 任务栏（游戏放大时隐藏） -->
              <div class="xp-taskbar" v-if="!gameExpanded">
                <div class="start-btn-wrapper">
                  <span class="start-btn" @click.stop="startMenuOpen = !startMenuOpen">🪟 开始</span>
                  <!-- XP 开始菜单 -->
                  <div v-if="startMenuOpen" class="start-menu" @click.stop>
                    <div class="start-menu-header">
                      <span class="user-avatar">👤</span>
                      <span class="user-name">千禧回忆</span>
                    </div>
                    <div class="start-menu-body">
                      <div class="menu-section">
                        <div class="menu-item" @click="startMenuOpen = false">
                          <span>🖥️</span>
                          <span>我的电脑</span>
                        </div>
                        <div class="menu-item" @click="startMenuOpen = false">
                          <span>🎮</span>
                          <span>森林冰火人</span>
                        </div>
                      </div>
                      <div class="menu-divider"></div>
                      <div class="menu-section">
                        <div class="menu-item shutdown-btn" @click="shutdown">
                          <span>🔌</span>
                          <span>关机</span>
                        </div>
                      </div>
                    </div>
                    <div class="start-menu-footer">
                      <span>🪟 Windows XP</span>
                    </div>
                  </div>
                </div>
                <span class="task-item" v-if="gameLaunched" @click="winMinimized = false" :class="{ 'task-active': !winMinimized }">🎮 森林冰火人</span>
                <span class="task-time">{{ xpTime }}</span>
              </div>
            </div>
          </div>
          <div class="monitor-stand"></div>
          <div class="monitor-base"></div>
        </div>

        <!-- 主机（可点击开机） -->
        <div class="pc-tower" @click="powerOn">
          <div class="tower-body">
            <div class="power-button" :class="{ 'power-on': isPoweredOn }">
              <span>{{ isPoweredOn ? '🟢' : '⏻' }}</span>
            </div>
            <div class="drive-slot">💿</div>
            <div class="usb-ports">🔌🔌</div>
          </div>
          <div class="tower-label">点击主机开机</div>
        </div>
      </div>

      <!-- ===== 宝藏（通关后才显示） ===== -->
      <div v-if="gameCompleted" class="treasure-reveal-pc">
        <div class="treasure-card">
          <span class="treasure-emoji">🎮</span>
          <div class="treasure-info">
            <span class="treasure-name">双人小游戏 · 森林冰火人</span>
            <span class="treasure-year">📅 2010年 · 4399经典</span>
          </div>
          <button class="treasure-btn" @click="showDetailPc = !showDetailPc">
            {{ showDetailPc ? '收起' : '查看详情' }}
          </button>
          <div v-if="showDetailPc" class="treasure-detail">
            <p>🔥❄️ 冰人和火人互相配合，躲避陷阱、收集钻石、一起到达终点。</p>
            <p class="treasure-memory">💭 和同桌约好，周五晚上在 QQ 上联机，结果总是被爸妈催"该关机了"。</p>
          </div>
        </div>
      </div>

      <!-- ===== 提示 ===== -->
      <div class="clue-area">
        <div class="clue-icon">💡</div>
        <div class="clue-text">
          <span v-if="!isPoweredOn">点击 <strong>主机</strong> 开机</span>
          <span v-else-if="!isBootComplete">⏳ 等待 Windows XP 启动……</span>
          <span v-else-if="!gameLaunched">双击桌面 <strong>"小游戏.exe"</strong> 开始玩 🎮</span>
          <span v-else-if="!resultShown" style="color:#ffd700;">🎮 <strong>键盘</strong> ← → 移动 · ↑/空格 跳跃 · 手机触屏操控</span>
          <span v-else style="color:#ffd700;">🎮 已通关！点击底部 📼 继续旅程</span>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const emit = defineEmits(['complete', 'unlock'])

// ===== 外部小游戏 iframe 链接 =====
const gameUrl = ref('https://luoxiaobin.github.io/fireboy_watergirl_web/')

// ===== 加载状态 =====
const iframeLoading = ref(false)
const iframeError = ref(false)
const iframeTimer = ref(null)
const iframeRef = ref(null)
const isFullscreen = ref(false)

// ===== 状态 =====
const isPoweredOn = ref(false)
const isBootComplete = ref(false)
const bootProgress = ref(0)
const gameLaunched = ref(false)
const gameCompleted = ref(false)
const winMinimized = ref(false)
const winMaximized = ref(false)
const xpTime = ref('')
const startMenuOpen = ref(false)
const showDetailPc = ref(false)
const resultShown = ref(false)
const gameExpanded = ref(false)
let bootTimer = null
let gameTimer = null
let timeTimer = null

// 实时获取北京时间（UTC+8）
const updateBeijingTime = () => {
  const now = new Date()
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000
  const beijing = new Date(utcMs + 8 * 3600000)
  const h = beijing.getHours()
  const m = String(beijing.getMinutes()).padStart(2, '0')
  xpTime.value = `${h}:${m}`
}

// ===== 开机 =====
const powerOn = () => {
  if (isPoweredOn.value || isBootComplete.value) return
  
  isPoweredOn.value = true
  if (navigator.vibrate) navigator.vibrate(20)
  
  // 模拟 XP 启动进度条
  bootProgress.value = 0
  let progress = 0
  bootTimer = setInterval(() => {
    progress += Math.random() * 6 + 2
    if (progress >= 100) {
      progress = 100
      clearInterval(bootTimer)
      isBootComplete.value = true
      if (navigator.vibrate) navigator.vibrate([30, 20])
    }
    bootProgress.value = progress
  }, 120)
}

// ===== 窗口控制 =====
const minimizeWin = () => { winMinimized.value = true }
const toggleMaximize = () => { winMaximized.value = !winMaximized.value }
const expandGame = () => {
  // 点击游戏区域放大到全屏
  if (!winMaximized.value) {
    winMaximized.value = true
    if (navigator.vibrate) navigator.vibrate(10)
  }
}
const closeWin = () => {
  gameLaunched.value = false
  winMinimized.value = false
  winMaximized.value = false
  iframeError.value = false
  iframeLoading.value = false
  if (iframeTimer.value) clearTimeout(iframeTimer.value)
}

// ===== 浏览器全屏（Fullscreen API） =====
const toggleFullscreen = async () => {
  // 用外层容器全屏，确保我们的UI（退出按钮等）仍然可见
  const el = document.querySelector('.game-screen-overlay') || iframeRef.value
  if (!el) return
  try {
    if (!document.fullscreenElement) {
      await el.requestFullscreen()
      isFullscreen.value = true
    } else {
      await document.exitFullscreen()
      isFullscreen.value = false
    }
  } catch (e) {
    console.warn('全屏失败:', e)
    // 降级：仅使用 CSS 最大化
    toggleMaximize()
  }
}

// 监听全屏变化
const onFullscreenChange = () => {
  isFullscreen.value = !!document.fullscreenElement
}

// ===== iframe 加载状态管理 =====
const onIframeLoad = () => {
  if (iframeTimer.value) clearTimeout(iframeTimer.value)
  iframeLoading.value = false
  // 跨域 iframe 无法检测内容，只能通过超时来判断是否真加载成功
  // 如果 load 触发后短时间内还能访问，说明加载了
  try {
    const iframe = iframeRef.value
    if (iframe && iframe.contentDocument && iframe.contentDocument.body) {
      const bodyText = iframe.contentDocument.body.innerText || ''
      if (bodyText.includes('已重置') || bodyText.includes('reset') || bodyText.includes('connection') || bodyText.length < 10) {
        iframeError.value = true
      }
    }
  } catch (e) {
    // 跨域，无法访问 contentDocument，忽略
  }
}

const onIframeError = () => {
  iframeLoading.value = false
  iframeError.value = true
  if (iframeTimer.value) clearTimeout(iframeTimer.value)
}

const openGameInNewTab = () => {
  window.open(gameUrl.value, '_blank')
}

// 重新加载 iframe（不改 gameLaunched 状态，只重置加载）
const retryGame = () => {
  iframeError.value = false
  iframeLoading.value = true
  if (iframeTimer.value) clearTimeout(iframeTimer.value)
  iframeTimer.value = setTimeout(() => {
    if (iframeLoading.value) {
      iframeLoading.value = false
      iframeError.value = true
    }
  }, 15000)
  // 强制重新加载 iframe
  const iframe = iframeRef.value
  if (iframe) {
    iframe.src = ''
    setTimeout(() => { iframe.src = gameUrl.value }, 200)
  }
}

// ===== 启动游戏 =====
const launchGame = () => {
  if (!isBootComplete.value || gameLaunched.value) return
  gameLaunched.value = true
  gameCompleted.value = false
  resultShown.value = false
  iframeError.value = false
  iframeLoading.value = true
  // 15 秒兜底超时（网络慢也不会误杀）
  if (iframeTimer.value) clearTimeout(iframeTimer.value)
  iframeTimer.value = setTimeout(() => {
    if (iframeLoading.value) {
      iframeLoading.value = false
      iframeError.value = true
    }
  }, 15000)
  if (navigator.vibrate) navigator.vibrate([20, 20, 20])
}

// ===== 游戏通关回调 =====
const onGameComplete = () => {
  // 关闭游戏窗口，回到 XP 桌面，标记通关完成
  closeWin()
  gameCompleted.value = true
  emit('unlock')
  if (navigator.vibrate) navigator.vibrate([50, 30, 50, 30])
  setTimeout(() => emit('complete'), 300)
}

// ===== 关机 =====
const shutdown = () => {
  startMenuOpen.value = false
  isPoweredOn.value = false
  isBootComplete.value = false
  bootProgress.value = 0
  gameLaunched.value = false
  gameCompleted.value = false
  resultShown.value = false
  iframeError.value = false
  iframeLoading.value = false
  if (iframeTimer.value) clearTimeout(iframeTimer.value)
  if (navigator.vibrate) navigator.vibrate([50, 20])
}

// ===== 点击外部关闭开始菜单 =====
onMounted(() => {
  const closeMenu = () => { startMenuOpen.value = false }
  document.addEventListener('click', closeMenu)

  // 监听全屏变化
  document.addEventListener('fullscreenchange', onFullscreenChange)

  // 启动北京时间定时器
  updateBeijingTime()
  timeTimer = setInterval(updateBeijingTime, 1000)

  onUnmounted(() => {
    document.removeEventListener('click', closeMenu)
    document.removeEventListener('fullscreenchange', onFullscreenChange)
    clearInterval(bootTimer)
    clearInterval(timeTimer)
    if (iframeTimer.value) clearTimeout(iframeTimer.value)
  })
})

// ===== 重置 =====
const resetPcPuzzle = () => {
  isPoweredOn.value = false
  isBootComplete.value = false
  bootProgress.value = 0
  gameLaunched.value = false
  gameCompleted.value = false
  resultShown.value = false
  gameExpanded.value = false
  winMinimized.value = false
  winMaximized.value = false
  showDetailPc.value = false
  iframeError.value = false
  iframeLoading.value = false
  if (iframeTimer.value) clearTimeout(iframeTimer.value)
  clearInterval(bootTimer)
  bootTimer = null
}
defineExpose({ resetPcPuzzle })
</script>

<style scoped>
/* ===== 全局 ===== */
.pc-puzzle-container {
  width: 100vw;
  min-height: 100vh;
  box-sizing: border-box;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(12px, 4vmin, 40px);
  overflow: auto;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.ambient-bg {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(ellipse at 30% 40%, rgba(180,140,100,0.03) 0%, transparent 60%);
  pointer-events: none;
}
.puzzle-wrapper {
  width: min(94vw, 62vh, 620px);
  max-width: 620px;
  max-height: 96vh;
  box-sizing: border-box;
  overflow-y: auto;
  background: linear-gradient(145deg, #2a1f16, #1a100a);
  border-radius: 32px;
  padding: 24px 20px 28px;
  box-shadow: 0 30px 80px rgba(0,0,0,0.8);
  border: 1px solid rgba(255,255,255,0.03);
  position: relative;
  z-index: 1;
}

/* ===== 标题 ===== */
.puzzle-header {
  text-align: center;
  margin-bottom: 20px;
  color: #c4b8a8;
}
.puzzle-icon { font-size: 28px; display: block; }
.puzzle-header h2 {
  font-size: 20px;
  font-weight: 700;
  margin: 4px 0 0;
  letter-spacing: 4px;
  color: #e8ddd0;
}
.puzzle-sub {
  font-size: 12px;
  color: rgba(255,255,255,0.2);
  letter-spacing: 2px;
}

/* ===== 电脑 ===== */
.pc-box {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  align-items: flex-end;
}

/* 显示器 */
.monitor {
  flex: 2;
  background: #222;
  border-radius: 12px 12px 0 0;
  padding: 10px 10px 0;
  border: 2px solid #444;
  border-bottom: none;
  transition: all 0.5s ease;
}
.monitor.monitor-on {
  border-color: #555;
}
.monitor-screen {
  background: #0a0a0a;
  border-radius: 6px;
  aspect-ratio: 4 / 3;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  position: relative;
  overflow: hidden;
}
.game-open .monitor-screen {
  aspect-ratio: 4 / 3;
}
/* 未开机 */
.screen-off {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 40px;
  color: rgba(255,255,255,0.05);
}
.off-text { font-size: 12px; color: rgba(255,255,255,0.05); }

/* 开机中 */
.screen-booting {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.boot-logo {
  font-size: 18px;
  font-weight: bold;
  color: rgba(255,255,255,0.2);
  letter-spacing: 2px;
}
.boot-loading-bar {
  width: 80%;
  height: 6px;
  background: rgba(255,255,255,0.05);
  border-radius: 4px;
  overflow: hidden;
}
.boot-loading-fill {
  height: 100%;
  background: linear-gradient(90deg, #4ecdc4, #44b39f);
  border-radius: 4px;
  transition: width 0.1s linear;
}
.boot-text { font-size: 12px; color: rgba(255,255,255,0.1); }

/* ===== 桌面（XP 风格） ===== */
.screen-on {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
  flex: 1;
  position: relative;
}

/* XP 经典壁纸（真实图片） */
.xp-wallpaper {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  border-radius: 0;
  background: url('/images/xp-bliss.png') center / cover no-repeat;
  z-index: 0;
}

/* 桌面图标（左上角排列） */
.desktop-icons {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  align-items: flex-start;
}
.desktop-icon {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 12px 4px 6px;
  border-radius: 4px;
  transition: all 0.15s;
  width: fit-content;
  border: 1px solid transparent;
}
.desktop-icon:hover {
  background: rgba(255,255,255,0.08);
  border-color: rgba(255,255,255,0.15);
}
.icon-box {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  background: rgba(255,255,255,0.04);
  border-radius: 4px;
  flex-shrink: 0;
}
.desktop-icon .icon-label {
  font-size: 11px;
  color: #e8e0d0;
  text-shadow: 0 1px 3px rgba(0,0,0,0.6);
  white-space: nowrap;
}
.game-icon:hover .icon-box {
  background: rgba(255,215,0,0.06);
}
.desktop-icon.icon-clicked {
  opacity: 0.25;
  pointer-events: none;
}

/* ===== 游戏窗口（XP 风格浮动窗口） ===== */
.game-screen-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
  animation: fadeInWindow 0.3s ease;
  pointer-events: none; /* 让点击穿透到内部窗口 */
}
@keyframes fadeInWindow {
  0% { transform: scale(0.9); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.game-window {
  width: 96%;
  height: 94%;
  max-width: 600px;
  max-height: 100%;
  background: #ece9d8;
  border: 2px solid #0055e5;
  border-radius: 8px 8px 0 0;
  box-shadow: 0 8px 40px rgba(0,0,0,0.6);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  pointer-events: auto;
}
.game-titlebar {
  background: linear-gradient(90deg, #0055e5, #4a8aff);
  color: white;
  font-size: 12px;
  font-weight: 600;
  padding: 5px 8px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.win-btns {
  font-size: 11px;
  opacity: 0.7;
}
.game-content {
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  background: #d4d0c8;
  position: relative;
}
.game-content-game {
  padding: 0 !important;
  flex: 1;
  min-height: 0;
  align-items: stretch;
  background: #0a0a0a;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}

/* iframe 小游戏 */
.game-iframe {
  width: 100%;
  height: 100%;
  min-height: 0;
  border: none;
  display: block;
  flex: 1;
}

/* ===== 点击放大遮罩 ===== */
.game-click-mask {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 5;
  background: rgba(0, 0, 0, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.3s ease;
}
.game-click-mask:hover {
  background: rgba(0, 0, 0, 0.1);
}
.game-click-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  letter-spacing: 2px;
  text-shadow: 0 2px 8px rgba(0,0,0,0.5);
  animation: hintPulse 2s ease-in-out infinite;
  pointer-events: none;
}
.click-icon {
  font-size: 32px;
  animation: iconBounce 1.5s ease-in-out infinite;
}
@keyframes hintPulse {
  0%, 100% { opacity: 0.7; }
  50% { opacity: 1; }
}
@keyframes iconBounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

/* ===== 全屏模式顶部栏 ===== */
.game-fullscreen-bar {
  position: absolute;
  top: 0; left: 0; right: 0;
  z-index: 5;
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 18px;
  color: rgba(255, 255, 255, 0.85);
  font-size: 13px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  letter-spacing: 1px;
  animation: slideDown 0.3s ease;
}
@keyframes slideDown {
  from { transform: translateY(-100%); }
  to { transform: translateY(0); }
}
.game-restore-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.7);
  padding: 5px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  transition: all 0.2s;
}
.game-restore-btn:hover {
  background: rgba(255, 80, 80, 0.3);
  border-color: rgba(255, 80, 80, 0.5);
  color: white;
}

.fullscreen-bar-btns {
  display: flex;
  gap: 8px;
}

/* 悬浮关闭按钮（全屏/最大化时右下角） */
.game-float-close {
  position: absolute;
  bottom: 16px;
  right: 16px;
  z-index: 10;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 80, 80, 0.5);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 80, 80, 0.4);
  color: white;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s;
  user-select: none;
  box-shadow: 0 4px 20px rgba(255, 80, 80, 0.3);
  animation: floatBtnIn 0.3s ease;
}
.game-float-close:hover {
  background: rgba(255, 80, 80, 0.7);
  transform: scale(1.1);
  box-shadow: 0 6px 30px rgba(255, 80, 80, 0.5);
}
.game-float-close:active {
  transform: scale(0.95);
}
@keyframes floatBtnIn {
  from { transform: scale(0); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

/* ===== 游戏封面（小视图） ===== */
.game-cover-screen {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.game-cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
}
.game-cover-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  z-index: 4;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.3s ease;
}
.game-cover-overlay:hover {
  background: rgba(0, 0, 0, 0.1);
}

/* 未启动/通关占位 */
.game-loading-placeholder {
  width: 100%;
  min-height: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: rgba(255,255,255,0.15);
  font-size: 14px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.game-loading-placeholder span:first-child { font-size: 36px; }

/* iframe 加载失败提示 */
.game-error {
  gap: 10px;
  padding: 20px;
  text-align: center;
}
.game-error span:first-child { font-size: 40px; }
.game-error-url {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.15);
  max-width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  word-break: break-all;
  padding: 4px 8px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 4px;
  font-family: monospace;
}
.game-error-actions {
  display: flex;
  gap: 10px;
  margin-top: 6px;
  flex-wrap: wrap;
  justify-content: center;
}
.game-error-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.5);
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.game-error-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.8);
}
.game-error-btn.primary {
  background: rgba(255, 215, 0, 0.08);
  border-color: rgba(255, 215, 0, 0.2);
  color: rgba(255, 215, 0, 0.7);
}
.game-error-btn.primary:hover {
  background: rgba(255, 215, 0, 0.15);
  border-color: rgba(255, 215, 0, 0.4);
  color: #ffd700;
}

/* 底部操作栏（通关成功 + 关闭页面） */
.game-bottom-bar {
  position: absolute;
  bottom: 58px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 6;
  display: flex;
  gap: 10px;
  padding: 8px 16px;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  border-radius: 30px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  animation: slideUpBar 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes slideUpBar {
  from { transform: translateX(-50%) translateY(20px); opacity: 0; }
  to { transform: translateX(-50%) translateY(0); opacity: 1; }
}
.game-action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  border: 1px solid transparent;
  user-select: none;
}
.game-action-btn span {
  font-size: 14px;
}
.game-win-btn {
  background: rgba(78, 205, 196, 0.12);
  border-color: rgba(78, 205, 196, 0.2);
  color: #4ecdc4;
}
.game-win-btn:hover {
  background: rgba(78, 205, 196, 0.2);
  border-color: rgba(78, 205, 196, 0.35);
  color: white;
  box-shadow: 0 4px 20px rgba(78, 205, 196, 0.15);
}
.game-close-btn {
  background: rgba(255, 80, 80, 0.1);
  border-color: rgba(255, 80, 80, 0.2);
  color: rgba(255, 107, 107, 0.8);
}
.game-close-btn:hover {
  background: rgba(255, 80, 80, 0.2);
  border-color: rgba(255, 80, 80, 0.35);
  color: white;
  box-shadow: 0 4px 20px rgba(255, 80, 80, 0.15);
}

/* 通关按钮 */
.win-done {
  color: #4ecdc4 !important;
  font-weight: 700;
}
.win-done:hover { color: #fff !important; background: rgba(78,205,196,0.2); }

.game-loading {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255,255,255,0.3);
  font-size: 14px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.game-emoji { font-size: 40px; }
.game-title {
  font-size: 14px;
  font-weight: bold;
  color: #1a1a1a;
}
.game-sub {
  font-size: 11px;
  color: #666;
}
.game-window-wide { max-width: 320px; }
/* 最大化 = 真正放大到整个屏幕（覆盖视口，盖住导航栏/顶部按钮） */
.game-screen-overlay.overlay-full {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2000;
  background: #0a0a0a;
  align-items: stretch;
  justify-content: stretch;
}
.win-maximized {
  max-width: 100% !important;
  width: 100%;
  height: 100%;
  border-radius: 0;
  border: none;
}
/* 全屏时隐藏 XP 标题栏（使用自定义全屏栏） */
.win-maximized .game-titlebar { display: none; }
/* 未最大化时限制游戏窗口最大宽度，最大化时铺满 */
.game-screen-overlay:not(.overlay-full) .game-window { max-width: min(560px, 96%); }
.win-btn {
  background: none; border: none; color: white; font-size: 12px;
  cursor: pointer; padding: 0 4px; opacity: 0.7; font-family: inherit;
  line-height: 1; min-width: 16px; text-align: center;
}
.win-btn:hover { opacity: 1; background: rgba(255,255,255,0.1); }
.win-close:hover { background: #c04040; }
.task-item { cursor: pointer; }
.task-item:hover { background: rgba(255,255,255,0.12); }
.task-active { background: rgba(255,255,255,0.1); border-color: rgba(255,255,255,0.08); }
.game-screenshot {
  width: 100%;
  height: auto;
  display: block;
  border-radius: 0 0 6px 6px;
}



/* ===== XP 任务栏 ===== */
.xp-taskbar {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  height: 26px;
  background: linear-gradient(180deg, #3c6db5 0%, #2450a0 50%, #1a3d7a 100%);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
  z-index: 3;
  border-radius: 0 0 4px 4px;
}
.start-btn-wrapper {
  position: relative;
}
.start-btn {
  background: linear-gradient(180deg, #4a8a30 0%, #3a7a20 100%);
  color: white;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 0 6px 6px 0;
  cursor: pointer;
  height: 20px;
  display: flex;
  align-items: center;
  text-shadow: 0 1px 1px rgba(0,0,0,0.3);
  user-select: none;
}
.start-btn:active { opacity: 0.8; }

/* ===== XP 开始菜单 ===== */
.start-menu {
  position: absolute;
  bottom: 100%;
  left: 0;
  width: 200px;
  background: #d4d0c8;
  border: 2px solid #0055e5;
  border-radius: 8px 8px 0 0;
  box-shadow: 4px -4px 20px rgba(0,0,0,0.5);
  z-index: 10;
  font-size: 12px;
  overflow: hidden;
  animation: menuSlide 0.15s ease-out;
}
@keyframes menuSlide {
  from { transform: translateY(8px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.start-menu-header {
  background: linear-gradient(180deg, #0055e5, #3a7ae0);
  color: white;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.user-avatar { font-size: 28px; }
.user-name { font-weight: 600; font-size: 14px; }
.start-menu-body { padding: 4px 0; }
.menu-section { display: flex; flex-direction: column; }
.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px;
  cursor: pointer;
  transition: all 0.1s;
  color: #1a1a1a;
}
.menu-item:hover {
  background: #3a7ae0;
  color: white;
}
.menu-item span:first-child { font-size: 18px; width: 24px; text-align: center; }
.menu-divider {
  height: 1px;
  background: #b8b4a8;
  margin: 2px 8px;
}
.shutdown-btn:hover {
  background: #c04040;
  color: white;
}
.start-menu-footer {
  background: #c0bbb0;
  padding: 4px 12px;
  font-size: 10px;
  color: #666;
  border-top: 1px solid #b0aca0;
}
.task-item {
  font-size: 10px;
  color: rgba(255,255,255,0.6);
  background: rgba(255,255,255,0.08);
  padding: 2px 8px;
  border-radius: 2px;
  border: 1px solid rgba(255,255,255,0.04);
}
.task-time {
  margin-left: auto;
  font-size: 10px;
  color: rgba(255,255,255,0.4);
  padding-right: 4px;
}

.monitor-stand {
  width: 30%;
  height: 6px;
  background: #333;
  margin: 0 auto;
  border-radius: 0 0 2px 2px;
}
.monitor-base {
  width: 50%;
  height: 4px;
  background: #2a2a2a;
  margin: 0 auto;
  border-radius: 0 0 4px 4px;
}

/* 主机 */
.pc-tower {
  flex: 1;
  background: #222;
  border-radius: 6px;
  padding: 10px 8px 12px;
  border: 2px solid #3a3a3a;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-height: 150px;
  justify-content: center;
}
.pc-tower:hover {
  border-color: rgba(255,215,0,0.08);
}
.tower-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
}
.power-button {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255,255,255,0.02);
  border: 2px solid rgba(255,255,255,0.04);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  transition: all 0.3s;
}
.power-button.power-on {
  border-color: #4ecdc4;
  background: rgba(78,205,196,0.04);
}
.drive-slot {
  font-size: 14px;
  color: rgba(255,255,255,0.03);
}
.usb-ports {
  font-size: 10px;
  color: rgba(255,255,255,0.02);
  letter-spacing: 4px;
}
.tower-label {
  font-size: 10px;
  color: rgba(255,255,255,0.05);
  margin-top: 4px;
}

/* ===== 宝藏 ===== */
.treasure-reveal-pc {
  animation: slideUpPc 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes slideUpPc {
  0% { transform: translateY(16px); opacity: 0; }
  100% { transform: translateY(0); opacity: 1; }
}
.treasure-card {
  background: linear-gradient(145deg, rgba(255,215,0,0.04), rgba(255,215,0,0.01));
  border: 1px solid rgba(255,215,0,0.08);
  border-radius: 16px;
  padding: 14px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.treasure-emoji { font-size: 28px; }
.treasure-info { flex: 1; display: flex; flex-direction: column; }
.treasure-name { font-size: 15px; font-weight: 600; color: #e8ddd0; }
.treasure-year { font-size: 11px; color: rgba(255,255,255,0.2); }
.treasure-btn {
  background: rgba(255,215,0,0.08);
  border: none;
  color: #ffd700;
  padding: 4px 14px;
  border-radius: 20px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
}
.treasure-btn:hover { background: rgba(255,215,0,0.15); }
.treasure-detail {
  width: 100%;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(255,255,255,0.03);
}
.treasure-detail p {
  font-size: 13px;
  color: rgba(255,255,255,0.4);
  line-height: 1.6;
  margin: 4px 0;
}
.treasure-detail .treasure-memory {
  color: rgba(255,255,255,0.2);
  font-size: 12px;
}

/* ===== 提示 ===== */
.clue-area {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255,255,255,0.02);
  border-radius: 16px;
  padding: 10px 16px;
  border: 1px solid rgba(255,255,255,0.02);
  margin-bottom: 12px;
}
.clue-icon { font-size: 16px; }
.clue-text {
  font-size: 13px;
  color: rgba(255,255,255,0.3);
}
.clue-text strong { color: #ffd700; font-weight: 600; }

/* ===== 重置 ===== */
.reset-btn {
  display: block;
  margin: 4px auto 0;
  background: none;
  border: 1px solid rgba(255,255,255,0.03);
  color: rgba(255,255,255,0.08);
  padding: 6px 20px;
  border-radius: 30px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
  letter-spacing: 2px;
}
.reset-btn:hover {
  color: rgba(255,255,255,0.2);
  border-color: rgba(255,255,255,0.06);
}

@media (max-width: 480px) {
  .puzzle-wrapper { padding: 16px; }
  .puzzle-header h2 { font-size: 17px; }
  .pc-box { flex-direction: column; align-items: center; }
  .monitor { width: 100%; }
  .pc-tower { width: 60%; min-height: 60px; flex-direction: row; }
  .tower-body { flex-direction: row; gap: 10px; }
  .tower-label { display: none; }
}
</style>
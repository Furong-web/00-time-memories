<template>
  <div class="wall-page">
    <!-- 背景粒子 -->
    <div class="bg-particles">
      <span v-for="i in 30" :key="i" class="particle" :style="{
        left: Math.random() * 100 + '%',
        top: Math.random() * 100 + '%',
        animationDelay: Math.random() * 8 + 's',
        animationDuration: (3 + Math.random() * 6) + 's',
        width: (2 + Math.random() * 4) + 'px',
        height: (2 + Math.random() * 4) + 'px',
      }"></span>
    </div>

    <!-- 全屏弹幕层 -->
    <DanmakuWall
      mode="fullscreen"
      :messages="danmakuMessages"
      :hide-button="true"
    />

    <!-- 返回按钮 -->
    <NuxtLink to="/" class="back-btn">← 返回</NuxtLink>

    <!-- 底部控制区 -->
    <div class="bottom-control" :class="{ expanded: panelOpen }">
      <!-- 收缩时的小条 -->
      <div class="control-bar" @click="panelOpen = !panelOpen">
        <span class="control-icon">{{ panelOpen ? '▼' : '▲' }}</span>
        <span class="control-title">
          💬 回忆留言墙 · {{ wallMessages.length }} 条留言 · {{ wallLetters.length }} 封信
        </span>
        <span class="control-hint">点击{{ panelOpen ? '收起' : '展开' }}</span>
      </div>

      <!-- 展开的面板 -->
      <div v-if="panelOpen" class="control-panel">
        <div class="panel-tabs">
          <button :class="{ active: activeTab === 'msg' }" @click="activeTab = 'msg'">
            📝 留言弹幕 ({{ wallMessages.length }})
          </button>
          <button :class="{ active: activeTab === 'letter' }" @click="activeTab = 'letter'">
            📮 未来信 ({{ wallLetters.length }})
          </button>
        </div>
        <div class="panel-list">
          <!-- 留言列表 -->
          <template v-if="activeTab === 'msg'">
            <div v-if="wallMessages.length === 0" class="panel-empty">
              <span class="empty-icon">💭</span>
              <span>还没有留言，去 QQ 空间说点什么吧~</span>
            </div>
            <div v-for="(m, i) in wallMessages" :key="'m'+i" class="panel-item">
              <span class="panel-avatar">{{ (m.user_name || '👤').slice(0, 1) }}</span>
              <div class="panel-body">
                <div class="panel-meta">
                  <span class="panel-name">{{ m.user_name }}</span>
                  <span class="panel-time">{{ formatTime(m.created_at) }}</span>
                </div>
                <span class="panel-text">{{ m.message }}</span>
              </div>
            </div>
          </template>

          <!-- 信件列表 -->
          <template v-if="activeTab === 'letter'">
            <div v-if="wallLetters.length === 0" class="panel-empty">
              <span class="empty-icon">📮</span>
              <span>还没有人写信，来做第一个时光寄信人吧~</span>
            </div>
            <div v-for="(l, i) in wallLetters" :key="'l'+i" class="panel-item letter-panel-item">
              <span class="panel-avatar">📮</span>
              <div class="panel-body">
                <div class="panel-meta">
                  <span class="panel-name">{{ l.user_name }}</span>
                  <span class="panel-year-badge">{{ l.target_year }}年后</span>
                  <span class="panel-time">{{ formatTime(l.created_at) }}</span>
                </div>
                <span class="panel-text letter-panel-text">{{ l.content }}</span>
              </div>
            </div>
          </template>
        </div>
        <!-- 留言输入框 -->
        <div v-if="activeTab === 'msg'" class="panel-input-row">
          <input
            v-model="msgInput"
            class="panel-input"
            placeholder="写下你的 00 后回忆..."
            maxlength="120"
            @keyup.enter="sendMessage"
          />
          <button
            class="panel-send-btn"
            :disabled="!msgInput.trim() || msgSending"
            @click="sendMessage"
          >{{ msgSending ? '...' : '发送' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import DanmakuWall from '~/components/DanmakuWall.vue'

const panelOpen = ref(false)
const activeTab = ref('msg')
const wallMessages = ref([])
const wallLetters = ref([])
const danmakuMessages = ref([])
const msgInput = ref('')
const msgSending = ref(false)

let refreshTimer = null

const loadData = async () => {
  try {
    const [msgRes, letterRes] = await Promise.all([
      $fetch('/api/messages'),
      $fetch('/api/future-letters'),
    ])
    wallMessages.value = msgRes.data || []
    wallLetters.value = letterRes.data || []
    danmakuMessages.value = msgRes.data || []
  } catch (e) {
    console.warn('加载留言/信件失败:', e.message)
  }
}

const sendMessage = async () => {
  const text = msgInput.value.trim()
  if (!text || msgSending.value) return
  msgSending.value = true
  try {
    // wall.vue 没有 auth，用本地存储或默认昵称
    let userName = '匿名同学'
    if (import.meta.client) {
      const saved = localStorage.getItem('qianxi_wall_nickname') || ''
      if (saved) userName = saved
    }
    await $fetch('/api/messages', {
      method: 'POST',
      body: { userName, message: text }
    })
    msgInput.value = ''
    // 刷新列表
    await loadData()
  } catch (e) {
    console.warn('发送留言失败:', e.message)
  } finally {
    msgSending.value = false
  }
}

const formatTime = (t) => {
  if (!t) return ''
  const d = new Date(t)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

onMounted(() => {
  loadData()
  // 每30秒自动刷新
  refreshTimer = setInterval(loadData, 30000)
})

onBeforeUnmount(() => {
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<style scoped>
/* ===== 页面全局 ===== */
.wall-page {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: radial-gradient(ellipse at center, #0d0a06 0%, #050302 100%);
  position: relative;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* ===== 背景粒子 ===== */
.bg-particles {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  pointer-events: none;
  overflow: hidden;
}
.particle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 215, 0, 0.06);
  animation: particleFloat linear infinite;
}
@keyframes particleFloat {
  0% { transform: translateY(100vh) scale(0); opacity: 0; }
  20% { opacity: 1; }
  80% { opacity: 1; }
  100% { transform: translateY(-10vh) scale(1); opacity: 0; }
}

/* ===== 返回按钮 ===== */
.back-btn {
  position: fixed;
  top: 16px;
  left: 16px;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.5);
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 13px;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.3s;
  letter-spacing: 1px;
}
.back-btn:hover {
  background: rgba(0, 0, 0, 0.7);
  color: rgba(255, 255, 255, 0.8);
}

/* ===== 底部控制区 ===== */
.bottom-control {
  position: fixed;
  bottom: 0;
  left: 0;
  width: 100%;
  z-index: 500;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
.control-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(20px);
  border-top: 1px solid rgba(255, 215, 0, 0.08);
  padding: 10px 20px;
  cursor: pointer;
  transition: all 0.3s;
  user-select: none;
}
.control-bar:hover {
  background: rgba(0, 0, 0, 0.8);
  border-top-color: rgba(255, 215, 0, 0.15);
}
.control-icon {
  font-size: 11px;
  color: rgba(255, 215, 0, 0.4);
}
.control-title {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.3);
  letter-spacing: 1px;
}
.control-hint {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.1);
}

.control-panel {
  background: rgba(0, 0, 0, 0.75);
  backdrop-filter: blur(20px);
  border-top: 1px solid rgba(255, 255, 255, 0.04);
  max-height: 45vh;
  display: flex;
  flex-direction: column;
  animation: slideUp 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}
@keyframes slideUp {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.panel-tabs {
  display: flex;
  gap: 4px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}
.panel-tabs button {
  flex: 1;
  background: none;
  border: 1px solid rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.2);
  padding: 8px;
  border-radius: 12px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
}
.panel-tabs button.active {
  color: #ffd700;
  border-color: rgba(255, 215, 0, 0.15);
  background: rgba(255, 215, 0, 0.04);
}

.panel-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.panel-list::-webkit-scrollbar { width: 3px; }
.panel-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
}

.panel-empty {
  text-align: center;
  padding: 40px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: rgba(255, 255, 255, 0.1);
  font-size: 13px;
}
.empty-icon { font-size: 36px; }

.panel-item {
  display: flex;
  gap: 10px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 12px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.02);
  transition: all 0.3s;
}
.panel-item:hover {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 215, 0, 0.06);
}
.panel-item.letter-panel-item {
  border-left: 2px solid rgba(255, 215, 0, 0.08);
}

.panel-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.04);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}

.panel-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.panel-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}
.panel-name {
  font-size: 12px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.15);
}
.panel-year-badge {
  font-size: 10px;
  background: rgba(255, 215, 0, 0.06);
  color: rgba(255, 215, 0, 0.3);
  padding: 1px 8px;
  border-radius: 10px;
}
.panel-time {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.04);
  margin-left: auto;
}
.panel-text {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.35);
  line-height: 1.6;
  word-break: break-all;
}
.panel-text.letter-panel-text {
  color: rgba(255, 215, 0, 0.25);
  font-style: italic;
}

/* 输入行 */
.panel-input-row {
  display: flex;
  gap: 8px;
  padding: 8px 16px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.03);
}
.panel-input {
  flex: 1;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 20px;
  padding: 8px 14px;
  color: rgba(255, 255, 255, 0.6);
  font-size: 13px;
  outline: none;
  transition: all 0.3s;
  font-family: inherit;
}
.panel-input:focus {
  border-color: rgba(255, 215, 0, 0.2);
  background: rgba(255, 255, 255, 0.06);
}
.panel-input::placeholder {
  color: rgba(255, 255, 255, 0.1);
}
.panel-send-btn {
  background: rgba(255, 215, 0, 0.08);
  border: 1px solid rgba(255, 215, 0, 0.15);
  color: #ffd700;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
  white-space: nowrap;
}
.panel-send-btn:hover:not(:disabled) {
  background: rgba(255, 215, 0, 0.15);
  border-color: rgba(255, 215, 0, 0.3);
}
.panel-send-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

/* ===== 响应式 ===== */
@media (max-width: 640px) {
  .back-btn { top: 10px; left: 10px; padding: 4px 12px; font-size: 12px; }
  .control-bar { padding: 8px 14px; }
  .control-title { font-size: 11px; }
  .panel-tabs { padding: 6px 12px; }
  .panel-tabs button { font-size: 12px; padding: 6px; }
  .panel-list { padding: 6px 12px 12px; }
}
</style>

<template>
  <div class="phone-puzzle-container">
    <div class="ambient-bg"></div>

    <div class="puzzle-wrapper">
      <!-- ===== 标题 ===== -->
      <div class="puzzle-header">
        <span class="puzzle-icon">📱</span>
        <h2>翻盖手机 · QQ空间</h2>
        <span class="puzzle-sub">{{ isUnlocked ? '💬 留言板已打开' : '输入密码 打开空间' }}</span>
      </div>

      <!-- ===== 手机主体 ===== -->
      <div class="phone-box" :class="{ 'phone-unlocked': isUnlocked }">
        <!-- 手机屏幕 -->
        <div class="phone-screen">
          <div class="screen-content">

            <!-- 顶部状态栏 -->
            <div class="status-bar">
              <span>📶 中国移动</span>
              <span>🔋 {{ phoneClock }}</span>
            </div>

            <!-- ========== 未解锁：显示密码输入 ========== -->
            <template v-if="!isUnlocked">
              <div class="screen-display">
                <span class="display-text">请输入空间密码</span>
              </div>
              <div class="password-dots">
                <span v-for="i in 4" :key="i" class="dot" :class="{ filled: i <= password.length }">
                  {{ i <= password.length ? '●' : '' }}
                </span>
              </div>
              <div v-if="errorMessage" class="error-message">{{ errorMessage }}</div>
            </template>

            <!-- ========== 已解锁：显示 QQ 空间留言板 ========== -->
            <template v-else>
              <div class="qzone-header">
                <span class="qzone-title">💬 我的留言板</span>
                <span class="qzone-count">共 {{ messages.length }} 条留言</span>
              </div>

              <div class="qzone-messages">
                <div 
                  v-for="(msg, idx) in messages" 
                  :key="idx"
                  class="message-item"
                  :class="{ 
                    'message-special': msg.isSpecial,
                    'message-revealed': msg.isSpecial && msg.revealed
                  }"
                  @click="clickMessage(msg)"
                >
                  <div class="msg-avatar">{{ msg.avatar }}</div>
                  <div class="msg-body">
                    <div class="msg-header">
                      <span class="msg-name">{{ msg.name }}</span>
                      <span class="msg-time">{{ msg.time }}</span>
                    </div>
                    <div class="msg-content" v-html="msg.content"></div>
                    <div v-if="msg.isSpecial && !msg.revealed" class="msg-hint">
                      💡 点击查看完整留言
                    </div>
                    <div v-if="msg.isSpecial && msg.revealed" class="msg-secret" v-html="msg.secret"></div>
                  </div>
                </div>
              </div>

              <!-- 翻页提示（纯装饰） -->
              <div class="qzone-footer">
                <span>‹ 上一页</span>
                <span>1/3</span>
                <span>下一页 ›</span>
              </div>
            </template>

          </div>
        </div>

        <!-- 手机键盘（未解锁时显示） -->
        <div class="phone-keypad" v-if="!isUnlocked">
          <div class="key-row">
            <button class="key" @click="pressKey('1')">1</button>
            <button class="key" @click="pressKey('2')">2</button>
            <button class="key" @click="pressKey('3')">3</button>
          </div>
          <div class="key-row">
            <button class="key" @click="pressKey('4')">4</button>
            <button class="key" @click="pressKey('5')">5</button>
            <button class="key" @click="pressKey('6')">6</button>
          </div>
          <div class="key-row">
            <button class="key" @click="pressKey('7')">7</button>
            <button class="key" @click="pressKey('8')">8</button>
            <button class="key" @click="pressKey('9')">9</button>
          </div>
          <div class="key-row">
            <button class="key key-clear" @click="clearPassword">⌫</button>
            <button class="key" @click="pressKey('0')">0</button>
            <button class="key key-confirm" @click="confirmPassword">#</button>
          </div>
        </div>

        <!-- 解锁后的宝藏 -->
        <div v-if="specialRevealed" class="treasure-reveal-phone">
          <div class="treasure-card">
            <span class="treasure-emoji">📸</span>
            <div class="treasure-info">
              <span class="treasure-name">大头贴 · 2008</span>
              <span class="treasure-year">📅 非主流滤镜 + 火星文水印</span>
            </div>
            <button class="treasure-btn" @click="showDetailPhone = !showDetailPhone">
              {{ showDetailPhone ? '收起' : '查看详情' }}
            </button>
            <div v-if="showDetailPhone" class="treasure-detail">
              <p>📸 那时候的大头贴，一定要用非主流滤镜，加上"莪們 哋 圊昋"这种火星文水印。</p>
              <p class="treasure-memory">💭 你和你最好的朋友，在商场角落的大头贴机里，拍了整整两版。</p>

              <!-- ===== 大头贴合照轮播 ===== -->
              <div class="photo-carousel">
                <div class="carousel-frame">
                  <div class="photo-slide" :style="{ transform: `translateX(-${photoCurrentIndex * 100}%)` }">
                    <div v-for="(photo, idx) in photoDescriptions" :key="idx" class="photo-item">
                      <div class="photo-inner">
                        <div class="photo-polaroid">
                          <div class="photo-image">
                            <img :src="photo.src" :alt="photo.label" class="photo-img" loading="lazy" />
                          </div>
                        </div>
                      </div>
                      <p class="photo-desc">{{ photo.desc }}</p>
                    </div>
                  </div>
                </div>
                <div class="carousel-dots">
                  <span
                    v-for="(_, idx) in photoDescriptions"
                    :key="'dot-' + idx"
                    class="carousel-dot"
                    :class="{ active: photoCurrentIndex === idx }"
                    @click="goToPhoto(idx)"
                  ></span>
                </div>
                <div class="carousel-hint">📷 共 {{ photoDescriptions.length }} 张 · 自动轮播中</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ===== 提示区 ===== -->
      <div class="clue-area">
        <div class="clue-icon">💡</div>
        <div class="clue-text">
          <span v-if="!isUnlocked">请输入 <strong>4位</strong> 密码（提示：2008年）</span>
          <span v-else-if="!specialRevealed" style="color:#4ecdc4;">👇 找找留言板里最特别的那一条</span>
          <span v-else style="color:#ffd700;">🎉 宝藏已解锁！</span>
        </div>
      </div>

      <!-- ===== 播放器控制 ===== -->
      <div v-if="isUnlocked" class="player-controls-phone">
        <button class="play-btn" @click="togglePlay">
          <span>{{ isPlaying ? '⏸' : '▶️' }}</span>
          <span class="play-label">{{ isPlaying ? '暂停' : '播放' }}</span>
        </button>
        <div class="volume-control-phone">
          <span>🔊</span>
          <input type="range" min="0" max="1" step="0.05" v-model.number="volume" @input="updateVolume" />
        </div>
      </div>

      <button class="reset-btn" @click="resetPhonePuzzle">⟳ 重置</button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import { useAudioPlayer } from '~/composables/useAudioPlayer'
import { useAuth } from '~/composables/useAuth'

const emit = defineEmits(['complete', 'unlock'])

// ===== 全局播放器 =====
const { isPlaying, volume, playSongByIndex, playMusic, pauseMusic, togglePlay, updateVolume } = useAudioPlayer()

// ===== 用户性别（用于大头贴合照展示） =====
const { user } = useAuth()
const userGender = computed(() => user.value?.gender || null)

// ===== 大头贴轮播图 =====
const photoCurrentIndex = ref(0)
let photoTimer = null

// 根据性别生成合照描述（含图片路径）
const photoDescriptions = computed(() => {
  const g = userGender.value
  if (g === 'male') {
    return [
      { style: 'boy-boy', label: '兄弟合照 · 2008', desc: '那年夏天，我们穿着校服在操场边的合照', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_两个中国_2026-07-02T03-05-29.png' },
      { style: 'boy-boy-2', label: '篮球场上的我们', desc: '放学后偷偷去打球，被老师抓个正着', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_两个中国_2026-07-02T03-05-45.png' },
      { style: 'mixed', label: '和她的合影', desc: '毕业前最后一次集体照，笑得最傻的那个', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_一个中国_2026-07-02T03-05-43.png' },
    ]
  } else if (g === 'female') {
    return [
      { style: 'girl-girl', label: '闺蜜合照 · 2008', desc: '那时候的我们，总觉得自己是最美的', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_两个中国_2026-07-02T03-05-37.png' },
      { style: 'girl-girl-2', label: '奶茶店的午后', desc: '一杯奶茶两个人喝，说好的一起瘦', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_两个中国_2026-07-02T03-05-39.png' },
      { style: 'mixed', label: '和他的合影', desc: '那天阳光很好，他刚好站在我旁边', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_一个中国_2026-07-02T03-05-43.png' },
    ]
  }
  // 未选择性别时显示混合
  return [
    { style: 'mixed', label: '我们的合照 · 2008', desc: '那年夏天，我们在大头贴机前的傻笑', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_一个中国_2026-07-02T03-05-43.png' },
    { style: 'mixed-2', label: '教室最后一排', desc: '老师说不要动，我们却在做鬼脸', src: '/photos/韩式大头贴照片_长条形竖向4格排列的拍立得风格照片_一群中国_2026-07-02T03-05-46.png' },
  ]
})

const startPhotoAutoPlay = () => {
  stopPhotoAutoPlay()
  photoTimer = setInterval(() => {
    photoCurrentIndex.value = (photoCurrentIndex.value + 1) % photoDescriptions.value.length
  }, 3500)
}

const stopPhotoAutoPlay = () => {
  if (photoTimer) { clearInterval(photoTimer); photoTimer = null }
}

const goToPhoto = (idx) => {
  photoCurrentIndex.value = idx
  stopPhotoAutoPlay()
  startPhotoAutoPlay()
}

// ===== 状态栏实时时间（北京时间 UTC+8，与电脑端一致）=====
const phoneClock = ref('')
function updatePhoneClock() {
  const now = new Date()
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000
  const beijing = new Date(utcMs + 8 * 3600000)
  const h = beijing.getHours()
  const m = String(beijing.getMinutes()).padStart(2, '0')
  phoneClock.value = `${h}:${m}`
}
let clockTimer = null

// ===== 状态 =====
const password = ref('')
const isUnlocked = ref(false)
const errorMessage = ref('')
const specialRevealed = ref(false)
const showDetailPhone = ref(false)

// ================================================================
// QQ 空间留言板数据
// ================================================================
const messages = ref([
  {
    avatar: '🐱',
    name: '小猫咪',
    time: '2008-06-12 18:30',
    content: '来踩踩～ 记得回踩哦！',
    isSpecial: false
  },
  {
    avatar: '⭐',
    name: '星晴',
    time: '2008-06-15 21:10',
    content: '路过～ 空间弄得真好看！',
    isSpecial: false
  },
  {
    avatar: '🌸',
    name: '樱花雨',
    time: '2008-06-18 12:45',
    content: '给你的空间浇浇水 💧',
    isSpecial: false
  },
  {
    avatar: '🎧',
    name: '耳机君',
    time: '2008-06-20 23:15',
    content: '这么晚还不睡？我刚听完《七里香》🎵',
    isSpecial: false
  },
  {
    avatar: '💌',
    name: '来自角落的信',
    time: '2008-06-22 07:23',
    content: '早安！记得吃早餐 🌅',
    isSpecial: true,
    revealed: false,
    secret: '其实…… 我一直很想告诉你，<br>那天在走廊上看到你笑，<br>我觉得整个夏天都亮了。<br><br>—— 你一直不知道的那个人'
  }
])

// ================================================================
// 音频（使用全局播放器，跨场景持续播放）
// ================================================================
// 已通过 useAudioPlayer() 获取 playSongByIndex / pauseMusic / togglePlay / updateVolume

// ================================================================
// 密码逻辑
// ================================================================
const pressKey = (digit) => {
  if (isUnlocked.value) return
  if (password.value.length >= 4) return
  password.value += digit
  errorMessage.value = ''
  if (navigator.vibrate) navigator.vibrate(5)
}

const clearPassword = () => {
  if (isUnlocked.value) return
  password.value = password.value.slice(0, -1)
}

const confirmPassword = () => {
  if (isUnlocked.value) return
  if (password.value.length !== 4) {
    errorMessage.value = '❌ 请输入4位密码'
    return
  }
  if (password.value === '2008') {
    isUnlocked.value = true
    emit('unlock')
    if (navigator.vibrate) navigator.vibrate([30, 50, 30])
    setTimeout(() => { playSongByIndex(1) }, 400)
  } else {
    errorMessage.value = '❌ 密码错误，再想想那年发生了什么……'
    if (navigator.vibrate) navigator.vibrate([30, 30, 30])
    password.value = ''
  }
}

// ================================================================
// 留言板交互
// ================================================================
const clickMessage = async (msg) => {
  if (!msg.isSpecial || msg.revealed) return
  msg.revealed = true
  specialRevealed.value = true
  // 同步提交到留言墙
  try {
    await $fetch('/api/messages', { method: 'POST', body: { userName: '💌 来自角落的信', message: msg.secret?.replace(/<br>/g, '\n') || '' } })
  } catch (e) {}
  if (navigator.vibrate) navigator.vibrate([20, 30, 20])
}

// ===== 场景完成：输入正确密码后通知父组件 =====
watch(isUnlocked, (val) => {
  if (val) setTimeout(() => emit('complete'), 1000)
})

// 大头贴详情展开/收起时控制轮播
watch(showDetailPhone, (val) => {
  if (val) startPhotoAutoPlay()
  else stopPhotoAutoPlay()
})

// ================================================================
// 加载 API 留言（合并到留言板）
// ================================================================
const loadApiMessages = async () => {
  try {
    const res = await $fetch('/api/messages')
    if (res.success && res.data && res.data.length > 0) {
      const apiMessages = res.data.map(m => ({
        avatar: '💬',
        name: m.user_name || '匿名同学',
        time: new Date(m.created_at).toLocaleString('zh-CN', { hour12: false }),
        content: m.message,
        isSpecial: false,
        fromApi: true
      }))
      // 追加到留言板末尾（放在特殊留言之前）
      const specialIdx = messages.value.findIndex(m => m.isSpecial)
      if (specialIdx >= 0) {
        messages.value.splice(specialIdx, 0, ...apiMessages)
      } else {
        messages.value.push(...apiMessages)
      }
    }
  } catch (e) {
    console.warn('⚠️ 加载留言失败:', e.message)
  }
}

onMounted(() => {
  loadApiMessages()
  // 如果大头贴详情已展开，启动轮播
  if (showDetailPhone.value) startPhotoAutoPlay()
  // 启动手机状态栏实时时钟
  updatePhoneClock()
  clockTimer = setInterval(updatePhoneClock, 1000)
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
})

// ================================================================
// 重置
// ================================================================
const resetPhonePuzzle = () => {
  password.value = ''
  isUnlocked.value = false
  errorMessage.value = ''
  specialRevealed.value = false
  showDetailPhone.value = false
  photoCurrentIndex.value = 0
  stopPhotoAutoPlay()
  messages.value.forEach(m => { if (m.isSpecial) m.revealed = false })
}
defineExpose({ resetPhonePuzzle })
</script>

<style scoped>
/* ===== 全局 ===== */
.phone-puzzle-container {
  width: 100vw;
  min-height: 100vh;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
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
  width: 100%;
  max-width: 400px;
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

/* ===== 手机 ===== */
.phone-box {
  background: linear-gradient(145deg, #3a3a3a, #222);
  border-radius: 24px;
  padding: 16px 12px 20px;
  box-shadow: 0 8px 30px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.05);
  border: 1px solid #444;
  transition: all 0.6s ease;
  margin-bottom: 16px;
}
.phone-box.phone-unlocked {
  border-color: rgba(255,215,0,0.2);
  box-shadow: 0 8px 40px rgba(255,215,0,0.04);
}

/* ===== 屏幕 ===== */
.phone-screen {
  background: linear-gradient(180deg, #1a2a1a, #0a1a0a);
  border-radius: 12px;
  padding: 10px 12px;
  min-height: 280px;
  border: 2px solid #555;
  box-shadow: inset 0 0 30px rgba(0,0,0,0.5);
  margin-bottom: 12px;
}
.screen-content {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 260px;
}
.status-bar {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: rgba(255,255,255,0.2);
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255,255,255,0.03);
}

/* ===== 密码输入 ===== */
.screen-display {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 0;
}
.display-text {
  font-size: 16px;
  color: rgba(255,255,255,0.2);
  text-align: center;
  letter-spacing: 1px;
}
.password-dots {
  display: flex;
  justify-content: center;
  gap: 16px;
  padding: 6px 0 4px;
}
.dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid rgba(255,255,255,0.08);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: #ffd700;
  transition: all 0.2s;
}
.dot.filled {
  border-color: #ffd700;
  background: rgba(255,215,0,0.04);
}
.error-message {
  text-align: center;
  font-size: 13px;
  color: #ff6b6b;
  min-height: 22px;
  padding-top: 2px;
}

/* ===== QQ 空间留言板 ===== */
.qzone-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0 8px;
  border-bottom: 1px solid rgba(255,215,0,0.04);
}
.qzone-title {
  font-size: 14px;
  font-weight: bold;
  color: rgba(255,215,0,0.3);
}
.qzone-count {
  font-size: 10px;
  color: rgba(255,255,255,0.06);
}
.qzone-messages {
  flex: 1;
  overflow-y: auto;
  padding: 6px 0;
  max-height: 180px;
}
.qzone-messages::-webkit-scrollbar { width: 2px; }
.qzone-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 4px; }

.message-item {
  display: flex;
  gap: 8px;
  padding: 6px 4px;
  border-bottom: 1px solid rgba(255,255,255,0.02);
  cursor: default;
  transition: all 0.2s;
}
.message-item.message-special {
  background: rgba(255,215,0,0.02);
  border-radius: 4px;
  cursor: pointer;
}
.message-item.message-special:hover {
  background: rgba(255,215,0,0.04);
}
.message-item.message-special.message-revealed {
  background: rgba(255,215,0,0.04);
  border-left: 2px solid #ffd700;
}
.msg-avatar {
  font-size: 18px;
  flex-shrink: 0;
  width: 28px;
  text-align: center;
}
.msg-body {
  flex: 1;
}
.msg-header {
  display: flex;
  gap: 10px;
  align-items: center;
}
.msg-name {
  font-size: 12px;
  font-weight: 600;
  color: rgba(255,255,255,0.15);
}
.msg-time {
  font-size: 9px;
  color: rgba(255,255,255,0.04);
}
.msg-content {
  font-size: 12px;
  color: rgba(255,255,255,0.08);
  padding: 2px 0;
}
.msg-hint {
  font-size: 10px;
  color: rgba(255,215,0,0.15);
  padding-top: 2px;
  animation: pulseHintMsg 1.5s ease-in-out infinite;
}
@keyframes pulseHintMsg {
  0%, 100% { opacity: 0.3; }
  50% { opacity: 1; }
}
.msg-secret {
  font-size: 13px;
  color: #ffd700;
  padding: 6px 8px;
  margin-top: 4px;
  background: rgba(255,215,0,0.03);
  border-radius: 6px;
  line-height: 1.6;
  animation: revealSecret 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes revealSecret {
  0% { transform: scale(0.8); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.qzone-footer {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: rgba(255,255,255,0.02);
  padding-top: 6px;
  border-top: 1px solid rgba(255,255,255,0.02);
}

/* ===== 手机键盘 ===== */
.phone-keypad {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.key-row {
  display: flex;
  gap: 6px;
}
.key {
  flex: 1;
  padding: 10px 0;
  border: none;
  border-radius: 8px;
  background: rgba(255,255,255,0.02);
  color: #c4b8a8;
  font-size: 18px;
  cursor: pointer;
  transition: all 0.15s;
  border: 1px solid rgba(255,255,255,0.02);
  font-family: inherit;
}
.key:active {
  transform: scale(0.94);
  background: rgba(255,255,255,0.04);
}
.key-clear {
  color: #ff6b6b;
  font-size: 16px;
}
.key-confirm {
  background: rgba(255,215,0,0.04);
  color: #ffd700;
  font-size: 18px;
}
.key-confirm:active {
  background: rgba(255,215,0,0.08);
}

/* ===== 宝藏 ===== */
.treasure-reveal-phone {
  animation: slideUpPhone 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes slideUpPhone {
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

/* ===== 大头贴合照轮播 ===== */
.photo-carousel {
  margin-top: 14px;
  border-radius: 16px;
  overflow: hidden;
  background: rgba(0,0,0,0.35);
  border: 1px solid rgba(255,215,0,0.08);
}
.carousel-frame {
  width: 100%;
  overflow: hidden;
  position: relative;
}
.photo-slide {
  display: flex;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  will-change: transform;
}
.photo-item {
  min-width: 100%;
  flex-shrink: 0;
  padding: 12px 10px 8px;
}
.photo-inner {
  display: flex;
  justify-content: center;
}
.photo-polaroid {
  background: #fff;
  padding: 6px 6px 28px;
  border-radius: 2px;
  box-shadow:
    0 2px 12px rgba(0,0,0,0.2),
    0 8px 32px rgba(0,0,0,0.12);
  transform: rotate(-1.5deg);
  max-width: 200px;
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.photo-polaroid:hover {
  transform: rotate(0deg) scale(1.04);
  box-shadow:
    0 4px 20px rgba(255,215,0,0.15),
    0 12px 40px rgba(0,0,0,0.18);
}
.photo-image {
  width: 188px;
  height: auto;
  aspect-ratio: 360/900;
  border-radius: 1px;
  overflow: hidden;
  background: #f0f0f0;
}
.photo-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  display: block;
  image-rendering: -webkit-optimize-contrast;
  filter: contrast(1.03) saturate(1.05);
  transition: transform 0.4s;
}
.photo-polaroid:hover .photo-img {
  transform: scale(1.02);
}
.photo-desc {
  text-align: center;
  font-size: 11px;
  color: rgba(255,215,0,0.4);
  margin-top: 10px;
  line-height: 1.5;
  font-style: italic;
  letter-spacing: 0.5px;
}
.carousel-dots {
  display: flex;
  justify-content: center;
  gap: 8px;
  padding: 8px 0 5px;
}
.carousel-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(255,255,255,0.1);
  cursor: pointer;
  transition: all 0.3s;
}
.carousel-dot.active {
  background: rgba(255,215,0,0.55);
  transform: scale(1.25);
  box-shadow: 0 0 6px rgba(255,215,0,0.2);
}
.carousel-hint {
  text-align: center;
  font-size: 10px;
  color: rgba(255,255,255,0.07);
  padding-bottom: 8px;
  letter-spacing: 1px;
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

/* ===== 播放器 ===== */
.player-controls-phone {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 6px 14px;
  background: rgba(255,255,255,0.02);
  border-radius: 30px;
  border: 1px solid rgba(255,255,255,0.02);
  margin-bottom: 12px;
}
.play-btn {
  background: none;
  border: none;
  color: #c4b8a8;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 20px;
  transition: all 0.3s;
}
.play-btn:hover { background: rgba(255,255,255,0.03); }
.play-label { font-size: 12px; }
.volume-control-phone {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}
.volume-control-phone input[type="range"] {
  flex: 1;
  accent-color: #ffd700;
  background: transparent;
  height: 2px;
}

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

/* ===== 响应式 ===== */
@media (max-width: 480px) {
  .puzzle-wrapper { padding: 16px; }
  .puzzle-header h2 { font-size: 17px; }
  .phone-box { padding: 12px 8px 16px; }
  .phone-screen { min-height: 240px; padding: 8px 10px; }
  .display-text { font-size: 16px; }
  .key { font-size: 16px; padding: 8px 0; }
  .qzone-messages { max-height: 150px; }
}
</style>
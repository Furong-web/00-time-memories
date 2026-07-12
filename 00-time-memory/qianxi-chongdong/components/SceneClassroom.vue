<template>
  <div class="tape-puzzle-container">
    <div class="ambient-bg"></div>

    <div class="puzzle-wrapper">
      
      <!-- ===== 标题 + 磁带面指示 ===== -->
      <div class="puzzle-header">
        <span class="puzzle-icon">📻</span>
        <h2>三年（1）班听力测试</h2>
        <span class="puzzle-sub">{{ isUnlocked ? '🎵 把磁带放进去……' : '转动磁带轮 解锁回忆' }}</span>
      </div>

      <!-- ===== 3D 磁带模型（可旋转 / 弹出 / 推回） ===== -->
      <div class="tape-box" :class="{ 'box-opened': isUnlocked }">

        <!-- 指向目标标记 -->
        <div class="target-marker" :class="{ 'target-reached': isUnlocked }">
          <span>✦</span>
          <span class="target-label">{{ isUnlocked ? '✅ 已解锁' : '目标 180°' }}</span>
        </div>

        <!-- Three.js 3D 磁带 -->
        <ThreeCassette
          ref="cassette3dRef"
          v-model:rotationAngle="rotationAngle"
          :isPlaying="isPlaying && tapeInserted"
          :interactable="!isUnlocked && !tapeInserted"
          :canEject="tapeInserted"
          class="cassette-3d"
          @pause-audio="onPauseAudio"
          @inserted="onInserted"
        />

        <!-- 放入磁带按钮（解锁后覆盖） -->
        <div v-if="isUnlocked && !tapeInserted && !isInserting" class="insert-overlay" @click.stop="insertTape">
          <span class="insert-btn">👆 放入</span>
        </div>

      </div>

      <div class="status-area">
        <div class="angle-display">
          <span class="angle-value">{{ Math.round(rotationAngle) }}°</span>
          <span class="angle-label">旋转角度</span>
        </div>
        <div class="status-badge" :class="{ 'badge-active': isUnlocked }">
          <span v-if="puzzleStatus === 'locked'">🔒 锁定</span>
          <span v-else-if="puzzleStatus === 'unlocked'">🎵 放入磁带</span>
          <span v-else-if="puzzleStatus === 'done'">✅ 听力完成</span>
          <span v-else class="now-playing">{{ isPlaying ? '🎧 ' : '⏸ ' }}{{ lessonInfo }}</span>
        </div>
      </div>

      <div class="clue-area">
        <div class="clue-icon">{{ tapeInserted ? '📖' : '💡' }}</div>
        <div class="clue-text">
          <span v-if="puzzleStatus === 'locked'">转动磁带轮到 <strong>180°</strong> 位置……</span>
          <span v-else-if="puzzleStatus === 'unlocked'" style="color:#ffd700;">🎵 点击「放入」开始听力测试</span>
          <span v-else-if="puzzleStatus === 'done'" style="color:#ffd700;">✅ 听力测试全部完成！</span>
          <span v-else style="color:#4ecdc4;">📖 三年级英语 · {{ currentLesson.unit }} · {{ currentLesson.name }}</span>
        </div>
      </div>

      <!-- ===== 播放器铭牌 + LED + 磁带面 ===== -->
      <div v-if="tapeInserted" class="deck-plate">
        <div class="brand-badge">AIWA</div>
        <div class="led-group">
          <span class="led-dot" :class="{ 'led-on': isPlaying, 'led-blink': isPlaying }"></span>
          <span class="led-label">TAPE</span>
        </div>
        <!-- A/B 面翻面按钮 -->
        <button
          v-if="!lessonDone"
          class="side-flip-btn"
          :class="{ 'side-b': !isSideA }"
          @click="flipSide"
          title="翻面 (F)"
        >
          <span class="side-label">{{ isSideA ? 'SIDE A' : 'SIDE B' }}</span>
          <span class="side-arrow">↔</span>
          <span class="key-hint">F</span>
        </button>
        <div class="brand-model">HS-TX310</div>
      </div>

      <!-- ===== 机械按键栏 ===== -->
      <div v-if="tapeInserted && !lessonDone" class="mech-keys">
        <!-- 上一首 -->
        <button class="mech-key key-sm" @click="onPrev" title="上一首">
          <span class="key-icon">⏮</span>
        </button>
        <!-- 快退 5s -->
        <button class="mech-key key-rew" @click="skipTime(-5)" title="快退 5 秒">
          <span class="key-icon">⏪</span>
          <span class="key-label">5s</span>
        </button>
        <!-- 播放/暂停 -->
        <button class="mech-key key-play" @click="onTogglePlay" title="播放 / 暂停">
          <span class="key-icon">{{ isPlaying ? '⏸' : '▶️' }}</span>
        </button>
        <!-- 快进 5s -->
        <button class="mech-key key-ff" @click="skipTime(5)" title="快进 5 秒">
          <span class="key-icon">⏩</span>
          <span class="key-label">5s</span>
        </button>
        <!-- 下一首 -->
        <button class="mech-key key-sm" @click="onNext" title="下一首">
          <span class="key-icon">⏭</span>
        </button>
      </div>

      <!-- ===== 播放模式按钮 ===== -->
      <div v-if="tapeInserted && !lessonDone" class="playmode-row">
        <button
          class="mode-btn"
          :class="{ 'mode-active': playMode === 'loop' }"
          @click="playMode = 'loop'"
          title="列表循环"
        >🔁</button>
        <button
          class="mode-btn"
          :class="{ 'mode-active': playMode === 'single' }"
          @click="playMode = 'single'"
          title="单曲循环"
        >🔂</button>
        <button
          class="mode-btn"
          :class="{ 'mode-active': playMode === 'shuffle' }"
          @click="playMode = 'shuffle'"
          title="随机播放"
        >🔀</button>
        <span class="mode-label">{{ modeLabel }}</span>
      </div>

      <!-- ===== 进度条 ===== -->
      <div v-if="tapeInserted" class="progress-bar-wrapper">
        <span class="time-display time-current">{{ formatTime(currentTime) }}</span>
        <input
          type="range"
          class="seek-bar"
          min="0"
          max="100"
          step="0.1"
          v-model.number="seekBarValue"
          @input="onSeek"
        />
        <span class="time-display time-total">{{ formatTime(duration) }}</span>
      </div>

      <!-- ===== 波形可视化 + 频谱均衡器 ===== -->
      <div v-if="tapeInserted && isPlaying" class="visualizer-wrap">
        <canvas ref="vizCanvas" class="viz-canvas" width="380" height="72"></canvas>
      </div>
      <div v-else-if="tapeInserted && !isPlaying" class="visualizer-wrap visualizer-paused">
        <div class="viz-placeholder">⏸ 暂停中</div>
      </div>

      <!-- ===== 紧凑音量 ===== -->
      <div v-if="tapeInserted" class="volume-row">
        <span class="vol-icon">🔊</span>
        <input type="range" min="0" max="1" step="0.05" v-model.number="volume" @input="updateVolume()" class="vol-slider" />
      </div>

      <!-- ===== 学习统计面板 ===== -->
      <div v-if="tapeInserted" class="stats-panel">
        <div class="stat-item">
          <span class="stat-icon">⏱</span>
          <span class="stat-value">{{ formatTime(sessionSeconds) }}</span>
          <span class="stat-label">已学时长</span>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item">
          <span class="stat-icon">📚</span>
          <span class="stat-value">{{ completedCount }}</span>
          <span class="stat-label">已完成</span>
        </div>
        <div class="stat-divider"></div>
        <div class="stat-item">
          <span class="stat-icon">💿</span>
          <span class="stat-value side-stat">{{ isSideA ? 'A' : 'B' }}</span>
          <span class="stat-label">当前面</span>
        </div>
      </div>

      <!-- ===== 听力完成弹窗 ===== -->
      <div v-if="tapeInserted && lessonDone" class="completion-popup">
        <div class="completion-card">
          <button class="completion-close" @click="lessonDone = false">✕</button>
          <div class="completion-icon">✅</div>
          <div class="completion-title">听力测试完成</div>
          <div class="completion-detail">
            <p>📖 三年级英语 · {{ currentLesson.name }}</p>
            <p>📅 三年（1）班 · 英语听力</p>
            <p class="completion-time">总时长 {{ formatTime(duration) }} · 学习 {{ formatTime(sessionSeconds) }}</p>
          </div>
          <button class="completion-reset" @click.stop="retryTape">🔄 再来一遍</button>
        </div>
      </div>

      <!-- ===== 播放中信息卡 ===== -->
      <div v-else-if="tapeInserted && !lessonDone" class="treasure-reveal">
        <div class="treasure-card">
          <span class="treasure-emoji">📻</span>
          <div class="treasure-info">
            <span class="treasure-name">{{ currentLesson.name }}</span>
            <span class="treasure-year">📅 {{ currentLesson.unit }} · {{ isSideA ? 'A面' : 'B面' }}</span>
          </div>
          <button class="treasure-btn" @click="showDetail = !showDetail">
            {{ showDetail ? '收起' : '查看详情' }}
          </button>
          <div v-if="showDetail" class="treasure-detail">
            <p>🎧 正在播放：{{ lessonInfo }}</p>
            <p>🔁 模式：{{ modeLabel }}</p>
            <p v-if="currentIndex + 1 < currentSideLessons.length">⏭ 下一课：{{ currentSideLessons[currentIndex + 1]?.name }}</p>
            <p class="treasure-memory">💭 那些年我们一起做过的听力题……</p>
          </div>
        </div>
      </div>


      <!-- ===== 底部工具栏：成绩单 + 小红花榜 ===== -->
      <div v-if="tapeInserted" class="bottom-toolbar">
        <button class="tool-btn" @click="showReport = true">📋 成绩单</button>
        <button class="tool-btn" @click="showFlowerBoard = true">🏆 小红花榜</button>
      </div>

      <!-- ===== 成绩单弹窗 ===== -->
      <div v-if="showReport" class="modal-overlay" @click.self="showReport = false">
        <div class="modal-paper report-modal">
          <button class="modal-close" @click="showReport = false">✕</button>
          <div class="report-header">
            <span class="report-stamp">✅</span>
            <h3>成 绩 单</h3>
            <span class="report-sub">三年（1）班 英语听力</span>
          </div>
          <div class="report-body" v-if="reportHistory.length > 0">
            <div class="report-entry" v-for="(entry, i) in reportHistory" :key="entry.id">
              <div class="report-index">{{ i + 1 }}</div>
              <div class="report-info">
                <span class="report-lesson">{{ entry.lessonName }}</span>
                <span class="report-date">{{ entry.date }}</span>
              </div>
              <div class="report-stats">
                <span class="report-duration">⏱ {{ formatTime(entry.duration) }}</span>
                <span class="report-count">📚 +{{ entry.completedCount }}</span>
              </div>
            </div>
          </div>
          <div class="report-empty" v-else>
            <p>还没有完成任何听力练习</p>
            <p class="report-hint">继续努力吧 💪</p>
          </div>
        </div>
      </div>

      <!-- ===== 小红花榜弹窗 ===== -->
      <div v-if="showFlowerBoard" class="modal-overlay" @click.self="showFlowerBoard = false">
        <div class="modal-paper flower-modal">
          <button class="modal-close" @click="showFlowerBoard = false">✕</button>
          <div class="flower-header">
            <span class="flower-crown">🏆</span>
            <h3>小 红 花 榜</h3>
            <span class="flower-sub">三年（1）班 · {{ flowerBoard.length }} 位同学</span>
          </div>
          <div class="flower-grid">
            <div
              v-for="c in flowerBoard"
              :key="c.name"
              class="flower-item"
              :class="{ 'flower-me': c.isUser }"
            >
              <div class="flower-avatar">{{ c.isUser ? '🧒' : '👦' }}</div>
              <div class="flower-name">{{ c.name }}</div>
              <div class="flower-count">
                <span v-for="n in Math.min(c.flowers, 5)" :key="n" class="flower-icon">🌸</span>
                <span v-if="c.flowers > 5" class="flower-more">+{{ c.flowers - 5 }}</span>
              </div>
              <div class="flower-num">{{ c.flowers }} 朵</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAudioPlayer } from '~/composables/useAudioPlayer'

const emit = defineEmits(['complete', 'unlock'])

// ===== 全局播放器 =====
const {
  isPlaying, volume, currentTime, duration, progressPercent,
  seekTo, playSongByIndex, togglePlay, updateVolume, formatTime,
  playClickSound, playUnlockSound, pauseMusic,
  resetAudio,
  getAnalyser,
} = useAudioPlayer()

// ===== 通用工具 =====
// 播放咔哒声并在 delay 后执行回调
const clickThen = (fn, delay = 50) => {
  playClickSound()
  setTimeout(fn, delay)
}
// localStorage 安全读写（JSON 自动序列化 / 反序列化）
const readStorage = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
const writeStorage = (key, value) => {
  try { localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)) } catch {}
}

// ===== 课程清单 =====
// A 面 & B 面
const lessonsSideA = [
  { unit: 'Unit 3', name: 'Lesson 1 - My Family' },
  { unit: 'Unit 3', name: 'Lesson 2 - At School' },
  { unit: 'Unit 3', name: 'Lesson 3 - My Day' },
]
const lessonsSideB = [
  { unit: 'Unit 4', name: 'Lesson 1 - My Week' },
  { unit: 'Unit 4', name: 'Lesson 2 - My Friend' },
  { unit: 'Unit 4', name: 'Lesson 3 - My Pet' },
]

const isSideA = ref(true)
const currentIndex = ref(0)
const lessonDone = ref(false)

const currentSideLessons = computed(() => isSideA.value ? lessonsSideA : lessonsSideB)
const currentLesson = computed(() => {
  const list = currentSideLessons.value
  const idx = Math.min(currentIndex.value, list.length - 1)
  return list[idx] || list[0]
})
const lessonInfo = computed(() => {
  return currentLesson.value ? `${currentLesson.value.unit} ${currentLesson.value.name}` : '英语听力'
})
// 当前状态机：locked → unlocked → done / playing
const puzzleStatus = computed(() => {
  if (!isUnlocked.value) return 'locked'
  if (!tapeInserted.value) return 'unlocked'
  if (lessonDone.value) return 'done'
  return 'playing'
})

// ===== 状态 =====
const rotationAngle = ref(0)
const isUnlocked = ref(false)
const tapeInserted = ref(false)
const isInserting = ref(false)
const showDetail = ref(false)
const cassette3dRef = ref(null)

const TARGET_ANGLE = 180
const ANGLE_TOLERANCE = 5

// 监听旋转角度变化 → 自动检测解锁
watch(rotationAngle, () => {
  if (!isUnlocked.value) checkUnlock()
})

// ===== 解锁 =====
const checkUnlock = () => {
  if (isUnlocked.value) return
  if (Math.abs(rotationAngle.value - TARGET_ANGLE) < ANGLE_TOLERANCE) {
    isUnlocked.value = true
    emit('unlock')
    playUnlockSound()
    if (navigator.vibrate) navigator.vibrate([30, 50, 30, 50, 30])
  }
}

// ===== 放入磁带（从上方降到底部，开始播放） =====
const insertTape = () => {
  if (!isUnlocked.value || tapeInserted.value || isInserting.value) return
  isInserting.value = true
  lessonDone.value = false
  // 先让磁带从顶部降到底部
  cassette3dRef.value?.setInserted()
  playClickSound()
  setTimeout(() => playClickSound(), 200)
  setTimeout(() => {
    tapeInserted.value = true
    isInserting.value = false
    // 重置学习统计
    sessionSeconds.value = 0
    completedCount.value = 0
    currentIndex.value = 0
    isSideA.value = true
    playSongByIndex(0)
    if (navigator.vibrate) navigator.vibrate(20)
  }, 600)
}

// ===== A/B 面翻面 =====
const flipSide = () => {
  pauseMusic()
  isSideA.value = !isSideA.value
  currentIndex.value = 0
  // 重新播放（仍然 index 0，但 display 变了）
  clickThen(() => playSongByIndex(0), 200)
}

// ===== 播放模式 =====
const playMode = ref('loop') // 'loop' | 'single' | 'shuffle'
const modeLabel = computed(() => {
  switch (playMode.value) {
    case 'loop': return '列表循环'
    case 'single': return '单曲循环'
    case 'shuffle': return '随机播放'
    default: return ''
  }
})

// ===== 根据模式获取下一首 index =====
const getNextIndex = () => {
  const len = currentSideLessons.value.length
  if (playMode.value === 'single') return currentIndex.value
  if (playMode.value === 'shuffle') {
    let ni
    do { ni = Math.floor(Math.random() * len) } while (ni === currentIndex.value && len > 1)
    return ni
  }
  // loop: 顺序下一首，到头回到 0
  return (currentIndex.value + 1) % len
}

// ===== 上一首/下一首（带模式感知） =====
const onPrev = () => {
  const len = currentSideLessons.value.length
  if (playMode.value === 'shuffle') {
    let ni
    do { ni = Math.floor(Math.random() * len) } while (ni === currentIndex.value && len > 1)
    currentIndex.value = ni
  } else {
    currentIndex.value = (currentIndex.value - 1 + len) % len
  }
  clickThen(() => playSongByIndex(0))
}

const onNext = () => {
  currentIndex.value = getNextIndex()
  clickThen(() => playSongByIndex(0))
}

// ===== 播放/暂停 + 咔嗒 =====
const onTogglePlay = () => {
  togglePlay()
  setTimeout(() => playClickSound(), 50)
}

// ===== 进度条拖拽 =====
const seekBarValue = ref(0)
watch(progressPercent, (val) => {
  if (!Number.isNaN(val) && Number.isFinite(val)) {
    seekBarValue.value = Math.max(0, Math.min(100, val))
  }
}, { immediate: true })
const onSeek = (e) => {
  const target = parseFloat(e.target.value)
  if (isNaN(target) || !Number.isFinite(target)) return
  const clamped = Math.max(0, Math.min(100, target))
  seekBarValue.value = clamped
  progressPercent.value = clamped
  seekTo()
}

// ===== 快进/快退（5秒跳转 + 卷轴爆发） =====
const skipTime = (delta) => {
  if (duration.value <= 0) return
  playClickSound()
  cassette3dRef.value?.spinBurst(Math.sign(delta))
  const newTime = Math.max(0, Math.min(currentTime.value + delta, duration.value))
  progressPercent.value = (newTime / duration.value) * 100
  seekTo()
}

// ===== 3D 磁带弹出/推回 音频联动 =====
// 弹出 → 彻底停止音频
const onPauseAudio = () => {
  pauseMusic()
}
// 推回 → 仅磁带归位（下方），不恢复播放；必须手动点击播放
const onInserted = () => {
  // 不做任何音频操作
}

// ===== 场景完成 =====
watch(tapeInserted, (val) => {
  if (val) setTimeout(() => emit('complete'), 800)
})

// ===== 音频自然播放完毕 → 标记完成 + 保存成绩单/小红花 =====
watch(isPlaying, (val, oldVal) => {
  if (!val && oldVal && tapeInserted.value && !lessonDone.value) {
    if (progressPercent.value >= 95) {
      lessonDone.value = true
      const count = completedCount.value + 1
      completedCount.value = count
      // 保存成绩记录到 localStorage
      saveReportEntry(lessonInfo.value, sessionSeconds.value, 1)
      // 更新小红花榜
      updateFlowerBoard(count)
      setTimeout(() => { pauseMusic() }, 100)
    }
  }
})

// ===== 再来一遍（保留磁带，重播音频） =====
const retryTape = () => {
  pauseMusic()
  currentIndex.value = 0
  isSideA.value = true
  showDetail.value = false
  lessonDone.value = false
  sessionSeconds.value = 0
  setTimeout(() => playSongByIndex(0), 150)
}

// ===== 完全重置（回到解锁前状态） =====
const resetPuzzle = () => {
  resetAudio()
  stopVisualizer()
  stopSessionTimer()
  lessonDone.value = false
  currentIndex.value = 0
  isSideA.value = true
  rotationAngle.value = 0
  isUnlocked.value = false
  tapeInserted.value = false
  isInserting.value = false
  showDetail.value = false
  seekBarValue.value = 0
  sessionSeconds.value = 0
  completedCount.value = 0
  // 同步重置 3D 磁带模型到初始状态
  cassette3dRef.value?.reset3D()
}
defineExpose({ resetPuzzle })

// ============================================================
// 🎵 波形可视化 + 频谱均衡器
// ============================================================
const vizCanvas = ref(null)
let vizAnimId = null
let analyser = null
let vizActive = false

function initVisualizer() {
  if (analyser) return
  analyser = getAnalyser()
  if (!analyser) return
  vizActive = true
  drawVisualizer()
}

function drawVisualizer() {
  if (!vizActive) return
  const canvas = vizCanvas.value
  if (!canvas) { vizAnimId = requestAnimationFrame(drawVisualizer); return }
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const bufferLength = analyser.frequencyBinCount
  const dataArray = new Uint8Array(bufferLength)
  analyser.getByteTimeDomainData(dataArray)

  const W = canvas.width
  const H = canvas.height

  ctx.clearRect(0, 0, W, H)

  // --- 背景暗光 ---
  const grad = ctx.createLinearGradient(0, 0, 0, H)
  grad.addColorStop(0, 'rgba(255,215,0,0.02)')
  grad.addColorStop(0.5, 'rgba(255,215,0,0.01)')
  grad.addColorStop(1, 'rgba(255,215,0,0.02)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, H)

  // --- 波形曲线（上半部分） ---
  ctx.beginPath()
  ctx.strokeStyle = 'rgba(255,215,0,0.6)'
  ctx.lineWidth = 1.5
  ctx.shadowColor = 'rgba(255,215,0,0.2)'
  ctx.shadowBlur = 4
  const sliceWidth = W / bufferLength
  let x = 0
  for (let i = 0; i < bufferLength; i++) {
    const v = dataArray[i] / 128.0
    const y = v * (H * 0.45)
    if (i === 0) ctx.moveTo(x, H - y)
    else ctx.lineTo(x, H - y)
    x += sliceWidth
  }
  ctx.stroke()

  // --- 频谱条（下半部分） ---
  const freqData = new Uint8Array(bufferLength)
  analyser.getByteFrequencyData(freqData)
  const barCount = 32
  const step = Math.floor(bufferLength / barCount)
  const barW = (W / barCount) * 0.7
  const gap = (W / barCount) * 0.3

  for (let i = 0; i < barCount; i++) {
    let sum = 0
    for (let j = 0; j < step; j++) {
      sum += freqData[i * step + j] || 0
    }
    const avg = sum / step
    const barH = (avg / 255) * (H * 0.35)
    const bx = i * (barW + gap) + gap * 0.5
    const by = H - barH

    // 渐变颜色：从金色到暖橙
    const intensity = avg / 255
    const r = 255
    const g = Math.floor(180 + 75 * intensity)
    const b = Math.floor(50 * intensity)
    ctx.fillStyle = `rgba(${r},${g},${b},${0.3 + 0.5 * intensity})`
    ctx.shadowBlur = 6
    ctx.shadowColor = `rgba(255,215,0,${0.1 + 0.15 * intensity})`
    ctx.fillRect(bx, by, barW, barH)
  }

  ctx.shadowBlur = 0

  vizAnimId = requestAnimationFrame(drawVisualizer)
}

function stopVisualizer() {
  vizActive = false
  if (vizAnimId) {
    cancelAnimationFrame(vizAnimId)
    vizAnimId = null
  }
}

// 播放时启动可视化
watch(isPlaying, (val) => {
  if (val && tapeInserted.value && !lessonDone.value) {
    initVisualizer()
  }
})

// ============================================================
// ⏱ 学习计时器
// ============================================================
const sessionSeconds = ref(0)
const completedCount = ref(0)
let sessionTimer = null
let lastTick = 0

function startSessionTimer() {
  if (sessionTimer) return
  lastTick = Date.now()
  sessionTimer = setInterval(() => {
    if (isPlaying.value) {
      const now = Date.now()
      sessionSeconds.value += (now - lastTick) / 1000
      lastTick = now
    } else {
      lastTick = Date.now()
    }
  }, 1000)
}

function stopSessionTimer() {
  if (sessionTimer) {
    clearInterval(sessionTimer)
    sessionTimer = null
  }
}

watch(tapeInserted, (val) => {
  if (val) startSessionTimer()
  else stopSessionTimer()
})

// ============================================================
// 📋 成绩单（localStorage 模拟后端）
// ============================================================
const STORAGE_KEY = 'classroom_report'
const showReport = ref(false)
const reportHistory = ref([])

function loadReport() {
  reportHistory.value = readStorage(STORAGE_KEY, [])
}

function saveReportEntry(lessonName, duration, count) {
  const entry = {
    id: Date.now(),
    date: new Date().toLocaleDateString('zh-CN'),
    lessonName,
    duration: Math.round(duration),
    completedCount: count,
  }
  reportHistory.value.unshift(entry)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reportHistory.value))
  } catch {}
}

// ============================================================
// 🏆 小红花榜（模拟全班数据）
// ============================================================
const STORAGE_FLOWER = 'classroom_flowers'
const showFlowerBoard = ref(false)

// 00 后常见同学姓名
const CLASSMATES = [
  '张雨欣', '李浩然', '王诗琪', '刘子轩', '陈思涵',
  '杨梓豪', '赵梦瑶', '黄俊杰', '周语彤', '吴宇航',
  '徐若溪', '孙昊天', '马可欣', '朱明哲', '林雨桐',
]

// 生成假同学数据 + 加载用户自己的红花
function generateFlowerBoard(userFlowers) {
  const user = { name: '🎧 你', flowers: userFlowers, isUser: true }
  const others = CLASSMATES.map(name => ({
    name,
    flowers: Math.max(0, userFlowers + Math.floor(Math.random() * 7) - 3),
    isUser: false,
  }))
  // 排序：红花数降序
  const all = [user, ...others].sort((a, b) => b.flowers - a.flowers)
  return all
}

const flowerBoard = ref([])

function updateFlowerBoard(userFlowers) {
  flowerBoard.value = generateFlowerBoard(userFlowers)
  writeStorage(STORAGE_FLOWER, userFlowers)
}

// ===== 初始化加载 =====
function loadLocalData() {
  loadReport()
  const savedFlowers = readStorage(STORAGE_FLOWER, 0) || 0
  flowerBoard.value = generateFlowerBoard(savedFlowers)
}

onMounted(() => {
  loadLocalData()
})

// ===== 键盘 =====
let handleKeydown
onMounted(() => {
  handleKeydown = (e) => {
    if (e.key === 'r') resetPuzzle()
    if (e.key === ' ' && tapeInserted.value && !lessonDone.value) { e.preventDefault(); onTogglePlay() }
    if (e.key === 'ArrowRight' && tapeInserted.value && !lessonDone.value) skipTime(5)
    if (e.key === 'ArrowLeft' && tapeInserted.value && !lessonDone.value) skipTime(-5)
    if (e.key === 'n' && tapeInserted.value && !lessonDone.value) onNext()
    if (e.key === 'p' && tapeInserted.value && !lessonDone.value) onPrev()
    if (e.key === 'f' && tapeInserted.value && !lessonDone.value) flipSide()
  }
  if (typeof window !== 'undefined') window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  if (typeof window !== 'undefined' && handleKeydown) window.removeEventListener('keydown', handleKeydown)
  stopVisualizer()
  stopSessionTimer()
})
</script>

<style scoped>
/* ===== 全局 ===== */
.tape-puzzle-container {
  width: 100vw;
  min-height: 100vh;
  background: radial-gradient(ellipse at center, #120e0a 0%, #060403 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  padding-bottom: 40px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}
.ambient-bg {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background:
    radial-gradient(ellipse at 30% 40%, rgba(140,100,60,0.04) 0%, transparent 60%),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 2px,
      rgba(0,0,0,0.03) 2px,
      rgba(0,0,0,0.03) 4px
    );
  pointer-events: none;
}

.puzzle-wrapper {
  width: 100%;
  max-width: 420px;
  background: linear-gradient(160deg, #322820 0%, #1e1610 40%, #16100a 100%);
  border-radius: 18px;
  padding: 20px 22px 30px;
  box-shadow:
    0 30px 80px rgba(0,0,0,0.85),
    0 0 0 3px rgba(80,60,40,0.15),
    inset 0 1px 0 rgba(255,255,255,0.03);
  position: relative;
  z-index: 1;
}
.puzzle-wrapper::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 18px;
  pointer-events: none;
  background:
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 3px,
      rgba(0,0,0,0.015) 3px,
      rgba(0,0,0,0.015) 4px
    );
}

/* ===== 标题 ===== */
.puzzle-header {
  text-align: center;
  margin-bottom: 24px;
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
  transition: all 0.5s ease;
}

/* ===== 磁带仓 ===== */
.tape-box {
  width: 100%;
  max-width: 340px;
  height: 320px;
  margin: 0 auto 16px;
  position: relative;
  border-radius: 16px;
  background: radial-gradient(ellipse at 50% 45%, #1a1410, #0a0806);
  box-shadow:
    inset 0 -12px 40px rgba(0,0,0,0.9),
    inset 0 6px 20px rgba(100,80,60,0.05),
    0 4px 0 rgba(60,40,20,0.3),
    0 8px 24px rgba(0,0,0,0.6);
  border: 3px solid;
  border-image: linear-gradient(135deg, #5a4a3a, #3a2a1a, #5a4a3a) 1;
  overflow: hidden;
  transition: all 0.8s cubic-bezier(0.34, 1.2, 0.64, 1);
}
.tape-box::after {
  content: '';
  position: absolute;
  inset: -6px;
  border: 2px solid rgba(120,100,70,0.2);
  border-radius: 19px;
  pointer-events: none;
  z-index: -1;
}
.tape-box.box-opened {
  transform: scale(1.02);
  box-shadow:
    inset 0 -12px 40px rgba(0,0,0,0.9),
    inset 0 6px 30px rgba(255,215,0,0.08),
    0 4px 0 rgba(60,40,20,0.3),
    0 8px 32px rgba(255,215,0,0.06);
  border-image: linear-gradient(135deg, #8a7a5a, #5a4a2a, #8a7a5a) 1;
}

.cassette-3d {
  width: 100%;
  height: 100%;
}

/* ===== 目标标记 ===== */
.target-marker {
  position: absolute;
  top: 10px;
  right: 16px;
  z-index: 5;
  pointer-events: none;
  opacity: 0.25;
  transition: all 0.5s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.target-marker span:first-child { font-size: 18px; color: rgba(255,215,0,0.15); }
.target-marker.target-reached { opacity: 1; }
.target-marker.target-reached span:first-child {
  color: #ffd700;
  animation: pulseGold 1s ease-in-out infinite;
}
.target-label {
  font-size: 8px;
  color: rgba(255,215,0,0.15);
  margin-top: 2px;
  white-space: nowrap;
}
.target-marker.target-reached .target-label { color: rgba(255,215,0,0.4); }
@keyframes pulseGold {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.3); }
}

/* ===== 放入磁带按钮 ===== */
.insert-overlay {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  background: rgba(0,0,0,0.4);
  animation: fadeIn 0.5s ease;
  cursor: pointer;
}
.insert-overlay:hover {
  background: radial-gradient(circle, rgba(0,0,0,0.2), rgba(0,0,0,0.4));
}
.insert-btn {
  font-size: 16px;
  color: #ffd700;
  background: rgba(0,0,0,0.5);
  padding: 10px 24px;
  border-radius: 30px;
  border: 1px solid rgba(255,215,0,0.15);
  backdrop-filter: blur(4px);
  letter-spacing: 2px;
}
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* ===== 状态区 ===== */
.status-area {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding: 0 8px;
}
.angle-value {
  font-size: 28px;
  font-weight: 300;
  color: #c4b8a8;
  font-variant-numeric: tabular-nums;
}
.angle-label {
  font-size: 10px;
  color: rgba(255,255,255,0.15);
  letter-spacing: 1px;
}
.status-badge {
  font-size: 12px;
  color: rgba(255,255,255,0.15);
  background: rgba(255,255,255,0.03);
  padding: 4px 14px;
  border-radius: 20px;
  border: 1px solid rgba(255,255,255,0.02);
  transition: all 0.5s ease;
}
.status-badge.badge-active {
  color: #ffd700;
  border-color: rgba(255,215,0,0.1);
  background: rgba(255,215,0,0.04);
}

/* ===== 线索 ===== */
.clue-area {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255,255,255,0.02);
  border-radius: 16px;
  padding: 12px 16px;
  border: 1px solid rgba(255,255,255,0.02);
  margin-bottom: 12px;
  min-height: 52px;
}
.clue-icon { font-size: 18px; }
.clue-text {
  font-size: 13px;
  color: rgba(255,255,255,0.3);
  line-height: 1.5;
}
.clue-text strong { color: #ffd700; font-weight: 600; }

/* ===== 播放器铭牌 + LED + 翻面按钮 ===== */
.deck-plate {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 6px 12px 8px;
  margin-bottom: 2px;
}
.brand-badge {
  font-family: 'Arial Black', 'Impact', sans-serif;
  font-size: 13px;
  font-weight: 900;
  letter-spacing: 2px;
  color: rgba(180,160,130,0.35);
  text-transform: uppercase;
}
.brand-model {
  font-family: 'Courier New', monospace;
  font-size: 10px;
  color: rgba(180,160,130,0.2);
  letter-spacing: 1px;
}
.led-group {
  display: flex;
  align-items: center;
  gap: 6px;
}
.led-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: rgba(60,50,40,0.3);
  box-shadow: 0 0 0 1px rgba(0,0,0,0.5);
  transition: all 0.3s;
}
.led-dot.led-on {
  background: #4f8;
  box-shadow: 0 0 6px rgba(68,255,136,0.5), 0 0 0 1px rgba(0,0,0,0.5);
}
.led-dot.led-blink {
  animation: ledPulse 2s ease-in-out infinite;
}
@keyframes ledPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.3; }
}
.led-label {
  font-size: 8px;
  color: rgba(180,160,130,0.2);
  letter-spacing: 2px;
}

/* ===== A/B 面翻面按钮 ===== */
.side-flip-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  background: linear-gradient(180deg, #3a3230 0%, #1f1a18 100%);
  border: 1px solid rgba(255,215,0,0.1);
  border-radius: 10px;
  padding: 3px 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-family: inherit;
}
.side-flip-btn:hover {
  border-color: rgba(255,215,0,0.3);
  box-shadow: 0 0 12px rgba(255,215,0,0.06);
}
.side-flip-btn.side-b {
  border-color: rgba(255,215,0,0.2);
  background: linear-gradient(180deg, #4a3a28 0%, #2a1f10 100%);
}
.side-label {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 1px;
  color: rgba(255,215,0,0.4);
  transition: color 0.3s;
}
.side-flip-btn.side-b .side-label { color: #ffd700; }
.side-arrow {
  font-size: 10px;
  color: rgba(255,215,0,0.2);
  transition: transform 0.3s;
}
.side-flip-btn:active .side-arrow {
  transform: rotate(180deg);
}
.key-hint {
  font-size: 8px;
  font-weight: 700;
  color: rgba(255,215,0,0.12);
  background: rgba(255,215,0,0.04);
  border: 1px solid rgba(255,215,0,0.06);
  border-radius: 4px;
  padding: 0 4px;
  line-height: 14px;
  margin-left: 2px;
  letter-spacing: 0;
}
.side-flip-btn:hover .key-hint {
  color: rgba(255,215,0,0.3);
  border-color: rgba(255,215,0,0.1);
}

/* ===== 机械按键栏 ===== */
.mech-keys {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 4px;
  margin-bottom: 4px;
}
.mech-key {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: none;
  cursor: pointer;
  border-radius: 12px;
  transition: all 0.12s ease;
  background: linear-gradient(180deg, #3a3230 0%, #1f1a18 100%);
  box-shadow:
    0 3px 0 #0d0a08,
    0 4px 8px rgba(0,0,0,0.5),
    inset 0 1px 0 rgba(255,255,255,0.04);
  position: relative;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.mech-key:active {
  transform: translateY(2px);
  box-shadow:
    0 1px 0 #0d0a08,
    0 2px 4px rgba(0,0,0,0.5),
    inset 0 1px 0 rgba(255,255,255,0.02);
  background: linear-gradient(180deg, #2a2422 0%, #181412 100%);
}
.mech-key.key-play {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  box-shadow:
    0 4px 0 #0d0a08,
    0 6px 12px rgba(0,0,0,0.5),
    inset 0 1px 0 rgba(255,215,0,0.06);
  background: linear-gradient(180deg, #4a3a28 0%, #2a1f10 100%);
}
.mech-key.key-play:active {
  transform: translateY(3px);
  box-shadow:
    0 1px 0 #0d0a08,
    0 3px 6px rgba(0,0,0,0.5),
    inset 0 1px 0 rgba(255,215,0,0.04);
  background: linear-gradient(180deg, #3a2a18 0%, #1a1008 100%);
}
.mech-key.key-play .key-icon {
  font-size: 22px;
  color: #ffd700;
}
.mech-key.key-ff, .mech-key.key-rew {
  width: 44px;
  height: 44px;
  border-radius: 10px;
}
.mech-key.key-ff .key-icon,
.mech-key.key-rew .key-icon {
  font-size: 17px;
  color: #c4b8a8;
}
.mech-key.key-ff .key-label,
.mech-key.key-rew .key-label {
  font-size: 8px;
  color: rgba(255,215,0,0.3);
  margin-top: -1px;
}
.mech-key.key-sm {
  width: 36px;
  height: 36px;
  border-radius: 8px;
}
.mech-key.key-sm .key-icon {
  font-size: 14px;
  color: rgba(255,255,255,0.35);
}
.mech-key::after {
  content: '';
  position: absolute;
  top: 15%;
  left: 25%;
  width: 50%;
  height: 40%;
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(255,255,255,0.03) 0%, transparent 70%);
  pointer-events: none;
}
.mech-key:hover { filter: brightness(1.18); }
.mech-key.key-play:hover {
  box-shadow:
    0 4px 0 #0d0a08,
    0 6px 16px rgba(255,215,0,0.15),
    inset 0 1px 0 rgba(255,215,0,0.1);
}

/* ===== 播放模式按钮 ===== */
.playmode-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 2px 4px 6px;
}
.mode-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: 1px solid rgba(255,255,255,0.04);
  background: rgba(255,255,255,0.02);
  cursor: pointer;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s ease;
  opacity: 0.25;
  filter: grayscale(0.8);
  padding: 0;
  line-height: 1;
}
.mode-btn:hover {
  opacity: 0.5;
  border-color: rgba(255,215,0,0.1);
}
.mode-btn.mode-active {
  opacity: 1;
  filter: grayscale(0);
  border-color: rgba(255,215,0,0.25);
  background: rgba(255,215,0,0.06);
  box-shadow: 0 0 8px rgba(255,215,0,0.06);
}
.mode-label {
  font-size: 10px;
  color: rgba(255,215,0,0.2);
  margin-left: 4px;
  letter-spacing: 1px;
  min-width: 48px;
}

/* ===== 进度条 ===== */
.progress-bar-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 8px 6px 8px;
}
.time-display {
  font-size: 11px;
  color: rgba(255,255,255,0.3);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  min-width: 36px;
}
.time-current { text-align: right; }
.time-total { text-align: left; }
.seek-bar {
  flex: 1;
  height: 4px;
  accent-color: #ffd700;
  background: rgba(255,255,255,0.05);
  border-radius: 4px;
  cursor: pointer;
  appearance: none;
}
.seek-bar::-webkit-slider-thumb {
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #ffd700;
  cursor: pointer;
  box-shadow: 0 0 20px rgba(255,215,0,0.2);
}
.seek-bar::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #ffd700;
  cursor: pointer;
  border: none;
}

/* ===== 波形可视化 ===== */
.visualizer-wrap {
  padding: 0 8px 6px;
  height: 72px;
}
.viz-canvas {
  width: 100%;
  height: 72px;
  border-radius: 8px;
  background: rgba(0,0,0,0.15);
  border: 1px solid rgba(255,215,0,0.04);
  display: block;
}
.visualizer-paused {
  display: flex;
  align-items: center;
  justify-content: center;
}
.viz-placeholder {
  font-size: 11px;
  color: rgba(255,255,255,0.08);
  letter-spacing: 2px;
}

/* ===== 紧凑音量 ===== */
.volume-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 8px 8px;
}
.vol-icon { font-size: 13px; opacity: 0.3; }
.vol-slider {
  flex: 1;
  height: 3px;
  accent-color: #ffd700;
  background: rgba(255,255,255,0.05);
  border-radius: 3px;
  cursor: pointer;
  appearance: none;
}
.vol-slider::-webkit-slider-thumb {
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255,215,0,0.5);
  cursor: pointer;
}
.vol-slider::-moz-range-thumb {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255,215,0,0.5);
  cursor: pointer;
  border: none;
}

/* ===== 学习统计面板 ===== */
.stats-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  padding: 6px 12px;
  margin: 0 8px 8px;
  background: rgba(255,255,255,0.01);
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.02);
}
.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 4px 0;
}
.stat-icon { font-size: 14px; opacity: 0.3; }
.stat-value {
  font-size: 16px;
  font-weight: 600;
  color: #e8ddd0;
  font-variant-numeric: tabular-nums;
}
.side-stat {
  color: #ffd700;
  font-size: 18px;
}
.stat-label {
  font-size: 9px;
  color: rgba(255,255,255,0.15);
  letter-spacing: 1px;
  text-transform: uppercase;
}
.stat-divider {
  width: 1px;
  height: 30px;
  background: rgba(255,255,255,0.03);
  margin: 0 4px;
}

/* ===== 播放内容文字 ===== */
.now-playing {
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 150px;
}

/* ===== 完成弹窗 ===== */
.completion-popup {
  animation: popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes popIn {
  0% { transform: scale(0.8); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.completion-card {
  background: linear-gradient(145deg, rgba(255,215,0,0.08), rgba(255,215,0,0.02));
  border: 1px solid rgba(255,215,0,0.15);
  border-radius: 20px;
  padding: 24px 20px;
  text-align: center;
  margin-bottom: 12px;
  position: relative;
}
.completion-close {
  position: absolute;
  top: 10px;
  right: 14px;
  background: none;
  border: none;
  color: rgba(255,255,255,0.2);
  font-size: 18px;
  cursor: pointer;
  padding: 4px 6px;
  line-height: 1;
  border-radius: 8px;
  transition: all 0.2s;
}
.completion-close:hover {
  color: rgba(255,215,0,0.5);
  background: rgba(255,215,0,0.06);
}
.completion-icon {
  font-size: 48px;
  margin-bottom: 8px;
  animation: bounceIn 0.6s 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes bounceIn {
  0% { transform: scale(0); }
  60% { transform: scale(1.2); }
  100% { transform: scale(1); }
}
.completion-title {
  font-size: 20px;
  font-weight: 700;
  color: #ffd700;
  letter-spacing: 3px;
  margin-bottom: 14px;
}
.completion-detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 18px;
}
.completion-detail p {
  margin: 0;
  font-size: 13px;
  color: rgba(255,255,255,0.3);
}
.completion-detail .completion-time {
  color: rgba(255,215,0,0.2);
  font-size: 12px;
}
.completion-reset {
  background: rgba(255,215,0,0.1);
  border: 1px solid rgba(255,215,0,0.2);
  color: #ffd700;
  padding: 8px 28px;
  border-radius: 25px;
  font-size: 14px;
  cursor: pointer;
  letter-spacing: 1px;
  transition: all 0.3s;
  font-family: inherit;
}
.completion-reset:hover {
  background: rgba(255,215,0,0.18);
  box-shadow: 0 0 20px rgba(255,215,0,0.1);
}

/* ===== 播放中信息卡 ===== */
.treasure-reveal {
  animation: slideUp 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes slideUp {
  0% { transform: translateY(20px); opacity: 0; }
  100% { transform: translateY(0); opacity: 1; }
}
.treasure-card {
  background: linear-gradient(145deg, rgba(255,215,0,0.04), rgba(255,215,0,0.01));
  border: 1px solid rgba(255,215,0,0.08);
  border-radius: 16px;
  padding: 16px 18px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.treasure-emoji { font-size: 32px; }
.treasure-info { flex: 1; display: flex; flex-direction: column; }
.treasure-name { font-size: 16px; font-weight: 600; color: #e8ddd0; }
.treasure-year { font-size: 11px; color: rgba(255,255,255,0.2); }
.treasure-btn {
  background: rgba(255,215,0,0.08);
  border: none;
  color: #ffd700;
  padding: 4px 16px;
  border-radius: 20px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
}
.treasure-btn:hover { background: rgba(255,215,0,0.15); }
.treasure-detail {
  width: 100%;
  margin-top: 10px;
  padding-top: 10px;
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

/* ===== 重置 ===== */
.reset-btn {
  display: block;
  margin: 20px auto 0;
  background: none;
  border: 1px solid rgba(255,255,255,0.06);
  color: rgba(255,215,0,0.2);
  padding: 8px 28px;
  border-radius: 30px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  letter-spacing: 2px;
}
.reset-btn:hover {
  color: rgba(255,215,0,0.5);
  border-color: rgba(255,215,0,0.12);
  background: rgba(255,215,0,0.04);
}

/* ===== 底部工具栏按钮 ===== */
.bottom-toolbar {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 16px;
  padding-bottom: 4px;
}
.tool-btn {
  background: rgba(255,215,0,0.06);
  border: 1px solid rgba(255,215,0,0.1);
  color: rgba(255,215,0,0.35);
  padding: 8px 22px;
  border-radius: 24px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: inherit;
  letter-spacing: 2px;
}
.tool-btn:hover {
  color: #ffd700;
  border-color: rgba(255,215,0,0.25);
  background: rgba(255,215,0,0.1);
  box-shadow: 0 0 20px rgba(255,215,0,0.08);
}

/* ===== 弹窗遮罩 ===== */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0,0,0,0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  animation: fadeIn 0.25s ease;
}
.modal-paper {
  position: relative;
  width: 100%;
  max-width: 380px;
  max-height: 80vh;
  overflow-y: auto;
  border-radius: 16px;
  padding: 28px 22px 22px;
  animation: popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.modal-close {
  position: absolute;
  top: 10px;
  right: 14px;
  background: none;
  border: none;
  color: rgba(255,255,255,0.15);
  font-size: 16px;
  cursor: pointer;
  padding: 4px;
  line-height: 1;
  transition: color 0.2s;
}
.modal-close:hover { color: rgba(255,255,255,0.4); }

/* ===== 成绩单 ===== */
.report-modal {
  background: linear-gradient(160deg, #2d281a 0%, #1e1a10 40%, #15120a 100%);
  border: 1px solid rgba(255,215,0,0.08);
}
.report-header {
  text-align: center;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255,215,0,0.04);
}
.report-stamp { font-size: 32px; display: block; margin-bottom: 4px; }
.report-header h3 {
  font-size: 18px;
  font-weight: 700;
  color: #ffd700;
  letter-spacing: 6px;
  margin: 0 0 4px;
}
.report-sub {
  font-size: 11px;
  color: rgba(255,215,0,0.2);
  letter-spacing: 2px;
}
.report-body { display: flex; flex-direction: column; gap: 8px; }
.report-entry {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255,255,255,0.01);
  border-radius: 10px;
  padding: 10px 12px;
  border: 1px solid rgba(255,215,0,0.03);
  transition: background 0.2s;
}
.report-entry:hover { background: rgba(255,255,255,0.02); }
.report-index {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: rgba(255,215,0,0.04);
  color: rgba(255,215,0,0.3);
  font-size: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.report-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.report-lesson { font-size: 13px; color: #e8ddd0; }
.report-date { font-size: 10px; color: rgba(255,255,255,0.15); }
.report-stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}
.report-duration { font-size: 11px; color: rgba(255,215,0,0.3); white-space: nowrap; }
.report-count { font-size: 11px; color: rgba(255,215,0,0.2); }
.report-empty {
  text-align: center;
  padding: 30px 0;
}
.report-empty p { font-size: 14px; color: rgba(255,255,255,0.15); margin: 6px 0; }
.report-hint { font-size: 12px !important; color: rgba(255,215,0,0.15) !important; }

/* ===== 小红花榜 ===== */
.flower-modal {
  background: linear-gradient(160deg, #2d2220 0%, #1a1210 100%);
  border: 1px solid rgba(255,215,0,0.06);
}
.flower-header {
  text-align: center;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid rgba(255,215,0,0.04);
}
.flower-crown { font-size: 28px; display: block; margin-bottom: 2px; }
.flower-header h3 {
  font-size: 17px;
  font-weight: 700;
  color: #ffd700;
  letter-spacing: 4px;
  margin: 0 0 4px;
}
.flower-sub {
  font-size: 10px;
  color: rgba(255,255,255,0.12);
  letter-spacing: 1px;
}
.flower-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.flower-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 10px 6px;
  border-radius: 12px;
  background: rgba(255,255,255,0.01);
  border: 1px solid rgba(255,255,255,0.02);
  transition: all 0.3s;
}
.flower-item:hover { background: rgba(255,255,255,0.02); }
.flower-item.flower-me {
  background: rgba(255,215,0,0.04);
  border-color: rgba(255,215,0,0.1);
  box-shadow: 0 0 12px rgba(255,215,0,0.03);
}
.flower-avatar { font-size: 22px; }
.flower-name {
  font-size: 11px;
  color: rgba(255,255,255,0.25);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.flower-item.flower-me .flower-name { color: #ffd700; font-weight: 600; }
.flower-count {
  display: flex;
  gap: 1px;
  flex-wrap: wrap;
  justify-content: center;
  min-height: 20px;
}
.flower-icon { font-size: 14px; }
.flower-more {
  font-size: 10px;
  color: rgba(255,215,0,0.3);
  margin-left: 2px;
}
.flower-num {
  font-size: 9px;
  color: rgba(255,255,255,0.08);
  letter-spacing: 1px;
}
.flower-item.flower-me .flower-num { color: rgba(255,215,0,0.3); }

/* ===== 响应式 ===== */
@media (max-width: 480px) {
  .puzzle-wrapper { padding: 16px; }
  .tape-box { max-width: 280px; height: 260px; }
  .angle-value { font-size: 22px; }
  .puzzle-header h2 { font-size: 17px; }
  .deck-plate { gap: 12px; padding: 4px 8px 6px; }
  .brand-badge { font-size: 11px; }
  .brand-model { font-size: 9px; }
  .mech-keys { gap: 6px; }
  .mech-key.key-play { width: 48px; height: 48px; }
  .mech-key.key-play .key-icon { font-size: 18px; }
  .mech-key.key-ff, .mech-key.key-rew { width: 38px; height: 38px; }
  .mech-key.key-ff .key-icon, .mech-key.key-rew .key-icon { font-size: 15px; }
  .mech-key.key-sm { width: 30px; height: 30px; }
  .mech-key.key-sm .key-icon { font-size: 12px; }
  .progress-bar-wrapper { gap: 6px; padding: 0 4px 8px 4px; }
  .time-display { font-size: 10px; min-width: 28px; }
  .stats-panel { padding: 4px 8px; }
  .stat-value { font-size: 14px; }
  .visualizer-wrap { height: 56px; }
}
</style>

<template>
  <div class="tape-puzzle-container">
    <div class="ambient-bg"></div>

    <div class="puzzle-wrapper">
      
      <!-- ===== 标题 ===== -->
      <div class="puzzle-header">
        <span class="puzzle-icon">📻</span>
        <h2>三年（1）班听力测试</h2>
        <span class="puzzle-sub">{{ isUnlocked ? '🎵 把磁带放进去……' : '转动磁带轮 解锁回忆' }}</span>
      </div>

      <!-- ===== 圆形磁带盒（内含真实图片） ===== -->
      <div class="tape-box" :class="{ 'box-opened': isUnlocked }">

        <div class="box-border"></div>
        
        <!-- 指向目标标记 -->
        <div class="target-marker" :class="{ 'target-reached': isUnlocked }">
          <span>✦</span>
          <span class="target-label">{{ isUnlocked ? '✅ 已解锁' : '目标 180°' }}</span>
        </div>

        <!-- 可旋转的磁带图片 -->
        <div 
          class="cassette-wrapper"
          :class="{ 'cassette-locked': isUnlocked }"
          @mousedown="startDrag"
          @touchstart="startDrag"
          @mouseup="endDrag"
          @touchend="endDrag"
          @mouseleave="endDrag"
          @mousemove="onDrag"
          @touchmove="onDrag"
        >
          <img 
            src="/images/cassette-tape.png" 
            class="cassette-img"
            :style="{ transform: `rotate(${rotationAngle}deg)` }"
            alt="英语听力磁带"
            draggable="false"
          />

          <!-- 旋转指示线 -->
          <div class="rotate-indicator" :style="{ transform: `rotate(${rotationAngle}deg)` }">
            <div class="indicator-line"></div>
          </div>
        </div>

        <!-- 指针 -->
        <div class="pointer" :style="{ transform: `rotate(${rotationAngle}deg)` }">
          <div class="pointer-tip"></div>
        </div>

        <!-- 放入磁带按钮（解锁后） -->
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
          <span v-if="!isUnlocked">🔒 锁定</span>
          <span v-else-if="!tapeInserted">🎵 放入磁带</span>
          <span v-else>{{ isPlaying ? '▶️ 播放中' : '⏸ 已暂停' }}</span>
        </div>
      </div>

      <div class="clue-area">
        <div class="clue-icon">💡</div>
        <div class="clue-text">
          <span v-if="!isUnlocked">转动磁带轮到 <strong>180°</strong> 位置……</span>
          <span v-else-if="!tapeInserted" style="color:#ffd700;">🎵 点击磁带，放入磁带盒</span>
          <span v-else style="color:#4ecdc4;">🎵 英语听力测试 · 播放中</span>
        </div>
      </div>

      <!-- ===== 简洁播放器控制（无进度条） ===== -->
      <div v-if="tapeInserted" class="player-controls">
        <button class="play-btn" @click="togglePlay">
          <span>{{ isPlaying ? '⏸' : '▶️' }}</span>
          <span class="play-label">{{ isPlaying ? '暂停' : '播放' }}</span>
        </button>
        
        <div class="volume-control">
          <span>🔊</span>
          <input type="range" min="0" max="1" step="0.05" v-model.number="volume" @input="updateVolume()" />
        </div>
      </div>

      <div v-if="tapeInserted" class="treasure-reveal">
        <div class="treasure-card">
          <span class="treasure-emoji">📻</span>
          <div class="treasure-info">
            <span class="treasure-name">听力测试完成</span>
            <span class="treasure-year">📅 三年（1）班 · 英语</span>
          </div>
          <button class="treasure-btn" @click="showDetail = !showDetail">
            {{ showDetail ? '收起' : '查看详情' }}
          </button>
          <div v-if="showDetail" class="treasure-detail">
            <p>✅ 英语听力测试已完成</p>
            <p class="treasure-memory">💭 那些年我们一起做过的听力题……</p>
          </div>
        </div>
      </div>

      <button class="reset-btn" @click="resetPuzzle">⟳ 重置</button>

    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useAudioPlayer } from '~/composables/useAudioPlayer'

const emit = defineEmits(['complete', 'unlock'])

// ===== 全局播放器（播放英语听力 index=0） =====
const { isPlaying, volume, playSongByIndex, togglePlay, updateVolume, formatTime, playClickSound, playUnlockSound, duckMusic, pauseMusic } = useAudioPlayer()

const localIsPlaying = isPlaying

// ===== 状态 =====
const rotationAngle = ref(0)
const isDragging = ref(false)
const lastX = ref(0)
const lastY = ref(0)
const isUnlocked = ref(false)
const tapeInserted = ref(false)
const isInserting = ref(false)
const showDetail = ref(false)

const TARGET_ANGLE = 180
const ANGLE_TOLERANCE = 6

// ===== 拖拽 =====
const startDrag = (e) => {
  if (isUnlocked.value) return
  isDragging.value = true
  const pos = getPos(e)
  lastX.value = pos.x; lastY.value = pos.y
  document.body.style.userSelect = 'none'
  document.body.style.cursor = 'grabbing'
  e.preventDefault?.()
}

const onDrag = (e) => {
  if (!isDragging.value || isUnlocked.value) return
  e.preventDefault?.()
  const pos = getPos(e)
  const dx = pos.x - lastX.value; const dy = pos.y - lastY.value
  const delta = (dx * 0.8 + dy * 0.6)
  let newAngle = rotationAngle.value + delta
  newAngle = Math.max(0, Math.min(newAngle, 360))
  rotationAngle.value = newAngle
  lastX.value = pos.x; lastY.value = pos.y
  if (Math.abs(newAngle % 10) < 0.3 && navigator.vibrate) navigator.vibrate(3)
  checkUnlock()
}

const endDrag = () => {
  isDragging.value = false
  document.body.style.userSelect = ''
  document.body.style.cursor = ''
}

const getPos = (e) => {
  if (e.touches && e.touches.length > 0) return { x: e.touches[0].clientX, y: e.touches[0].clientY }
  if (e.changedTouches && e.changedTouches.length > 0) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY }
  return { x: e.clientX, y: e.clientY }
}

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

// ===== 放入磁带 =====
const insertTape = () => {
  if (!isUnlocked.value || tapeInserted.value || isInserting.value) return
  isInserting.value = true
    playClickSound()
  setTimeout(() => playClickSound(), 200)
  setTimeout(() => {
    tapeInserted.value = true
    isInserting.value = false
    playSongByIndex(0)
    if (navigator.vibrate) navigator.vibrate(20)
  }, 600)
}

// ===== 场景完成 =====
watch(tapeInserted, (val) => {
  if (val) setTimeout(() => emit('complete'), 800)
})

// ===== 重置 =====
const resetPuzzle = () => {
  pauseMusic()
  rotationAngle.value = 0; isUnlocked.value = false
  tapeInserted.value = false; isInserting.value = false
  showDetail.value = false
}

// ===== 键盘 =====
let handleKeydown
onMounted(() => {
  handleKeydown = (e) => {
    if (e.key === 'r') resetPuzzle()
    if (e.key === ' ' && tapeInserted.value) { e.preventDefault(); togglePlay() }
  }
  if (typeof window !== 'undefined') window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  if (typeof window !== 'undefined' && handleKeydown) window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
/* ===== 全局 ===== */
.tape-puzzle-container {
  width: 100vw;
  min-height: 100vh;
  background: radial-gradient(ellipse at center, #1a120e 0%, #0a0604 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  overflow: hidden;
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
  max-width: 420px;
  background: linear-gradient(145deg, #2a1f16, #1a100a);
  border-radius: 32px;
  padding: 24px 24px 28px;
  box-shadow: 0 30px 80px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.03);
  position: relative;
  z-index: 1;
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

/* ===== 圆形磁带盒 ===== */
.tape-box {
  width: 280px;
  height: 280px;
  margin: 0 auto 20px;
  position: relative;
  border-radius: 50%;
  background: radial-gradient(ellipse at 40% 35%, #3a2a1a, #1a1008);
  box-shadow: 
    inset 0 -8px 30px rgba(0,0,0,0.8),
    inset 0 8px 30px rgba(255,200,150,0.04),
    0 10px 40px rgba(0,0,0,0.5);
  border: 2px solid rgba(255,255,255,0.03);
  touch-action: none;
  transition: all 0.8s cubic-bezier(0.34, 1.2, 0.64, 1);
}
.tape-box.box-opened {
  transform: scale(1.02);
  box-shadow: 
    inset 0 -8px 30px rgba(0,0,0,0.8),
    inset 0 8px 50px rgba(255,215,0,0.06),
    0 10px 60px rgba(255,215,0,0.04);
  border-color: rgba(255,215,0,0.06);
}

.box-border {
  position: absolute;
  top: -4px;
  left: -4px;
  width: calc(100% + 8px);
  height: calc(100% + 8px);
  border-radius: 50%;
  border: 2px solid rgba(180,140,100,0.06);
  pointer-events: none;
}

/* ===== 可旋转的磁带图片 ===== */
.cassette-wrapper {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 65%;
  height: auto;
  transform: translate(-50%, -50%);
  cursor: grab;
  touch-action: none;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cassette-wrapper:active { cursor: grabbing; }
.cassette-wrapper.cassette-locked {
  cursor: default;
  pointer-events: none;
  opacity: 0.5;
  filter: brightness(0.6);
}

.cassette-img {
  width: 100%;
  height: auto;
  display: block;
  user-select: none;
  -webkit-user-drag: none;
  transition: transform 0.05s linear;
}

/* 图片上的旋转指示标记 */
.rotate-indicator {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 2px;
  height: 50%;
  transform-origin: center top;
  pointer-events: none;
  z-index: 3;
}
.indicator-line {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 2px;
  height: 16px;
  background: rgba(255,215,0,0.3);
  border-radius: 2px;
}

/* ===== 指针 ===== */
.pointer {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 2px;
  height: 64px;
  transform-origin: center bottom;
  z-index: 3;
  pointer-events: none;
}
.pointer-tip {
  position: absolute;
  top: -6px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom: 12px solid rgba(255,215,0,0.4);
}

/* ===== 目标标记 ===== */
.target-marker {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(180deg) translateY(-76px);
  z-index: 4;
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

/* ===== 放入磁带按钮（解锁后覆盖） ===== */
.insert-overlay {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  background: radial-gradient(circle, rgba(0,0,0,0.3), rgba(0,0,0,0.5));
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

/* ===== 播放器 ===== */
.player-controls {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  background: rgba(255,255,255,0.02);
  border-radius: 30px;
  border: 1px solid rgba(255,255,255,0.02);
  margin-bottom: 8px;
  flex-wrap: wrap;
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
  padding: 4px 12px;
  border-radius: 20px;
  transition: all 0.3s;
}
.play-btn:hover { background: rgba(255,255,255,0.03); }
.play-label { font-size: 12px; }

/* 歌单信息 */
.song-info {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 100px;
}
.song-emoji { font-size: 20px; }
.song-name {
  font-size: 14px;
  font-weight: 600;
  color: #f0e8d8;
  white-space: nowrap;
}
.song-index {
  font-size: 11px;
  color: rgba(255,255,255,0.3);
  background: rgba(255,255,255,0.05);
  padding: 1px 8px;
  border-radius: 10px;
}

/* 切歌按钮 */
.player-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
}
.skip-btn {
  background: none;
  border: none;
  color: #888;
  font-size: 16px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 50%;
  transition: all 0.2s;
}
.skip-btn:hover { background: rgba(255,255,255,0.06); color: #ddd; }

.volume-control {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 80px;
  max-width: 160px;
}
.volume-control input[type="range"] {
  flex: 1;
  width: 100%;
  min-width: 0;
  accent-color: #ffd700;
  background: transparent;
  height: 2px;
}
.time-display {
  font-size: 11px;
  color: rgba(255,255,255,0.2);
  font-variant-numeric: tabular-nums;
  min-width: 70px;
  text-align: right;
}

/* ===== 进度条 ===== */
.progress-bar-wrapper {
  padding: 0 8px 12px 8px;
}
.seek-bar {
  width: 100%;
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

/* ===== 宝藏 ===== */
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
  margin: 16px auto 0;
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
  .tape-box { width: 220px; height: 220px; }
  .cassette-wrapper { width: 60%; }
  .pointer { height: 50px; }
  .target-marker { transform: translate(-50%, -50%) rotate(180deg) translateY(-60px); }
  .angle-value { font-size: 22px; }
  .puzzle-header h2 { font-size: 17px; }
  .player-controls { gap: 8px; padding: 6px 12px; }
  .time-display { font-size: 10px; min-width: 50px; }
  .volume-control { min-width: 60px; }
  .play-btn { font-size: 14px; padding: 2px 8px; }
}
</style>
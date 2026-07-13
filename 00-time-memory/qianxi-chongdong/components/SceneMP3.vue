<!-- components/MP3Puzzle.vue -->
<template>
  <div class="mp3-container">
    <div class="ambient-bg"></div>
    <div class="puzzle-wrapper">
      <!-- 标题 -->
      <div class="puzzle-header">
        <span class="puzzle-icon">🎵</span>
        <h2>MP3播放器</h2>
        <span class="puzzle-sub">{{ isUnlocked ? '🎶 找到那首歌了' : '长按 ▶ 开机' }}</span>
      </div>

      <!-- MP3主体 -->
      <div class="mp3-player" :class="{ 'mp3-on': isPoweredOn }">
        <!-- 屏幕 -->
        <div class="mp3-screen">
          <div class="screen-content">
            <!-- 未开机 -->
            <template v-if="!isPoweredOn">
              <div class="screen-off-state">
                <span class="off-icon">🎵</span>
                <span class="off-hint">长按 ▶ 开机</span>
              </div>
            </template>

            <!-- 开机中 -->
            <template v-else-if="!isBootComplete">
              <div class="screen-booting-state">
                <span class="boot-text">🔋 加载中...</span>
                <div class="boot-bar"><div class="boot-fill" :style="{ width: bootProgress + '%' }"></div></div>
              </div>
            </template>

            <!-- 已开机 -->
            <template v-else>
              <div class="screen-on-state">
                <div class="now-playing">
                  <span class="song-icon">🎵</span>
                  <span class="song-name">{{ currentSong }}</span>
                  <span class="song-artist">— {{ currentArtist }}</span>
                </div>
                <div class="play-status">
                  <span>▶ {{ isPlaying ? '播放中' : '已暂停' }}</span>
                  <span class="play-time">{{ currentTimeDisplay }}</span>
                </div>

                <!-- 快进快退 -->
                <div v-if="isPoweredOn && isBootComplete && duration > 0" class="skip-controls">
                  <button class="skip-btn skip-back" @click="skipTime(-10)">⏪</button>
                  <span class="skip-label">-10s</span>
                  <span class="skip-divider">|</span>
                  <span class="skip-label">+10s</span>
                  <button class="skip-btn skip-fwd" @click="skipTime(10)">⏩</button>
                </div>

                <!-- 前奏倒计时 -->
                <div v-if="showCountdown" class="countdown-overlay">
                  <div class="countdown-dot" :class="{ 'dot-pulse': showCountdown }">
                    <span class="countdown-num">{{ countdownNum || '' }}</span>
                  </div>
                  <span class="countdown-label">前奏中…</span>
                </div>

                <!-- 歌词 -->
                <div v-else-if="isPlaying && hasLyrics" class="mp3-lyrics">
                  <span class="mp3-lyric-prev">{{ mp3Lyrics.prev }}</span>
                  <span class="mp3-lyric-curr">{{ mp3Lyrics.curr }}</span>
                  <span class="mp3-lyric-next">{{ mp3Lyrics.next }}</span>
                </div>
                <div v-if="!secretFound" class="folder-hint">
                  📂 按 ⏭ 两次 进入隐藏文件夹
                </div>
                <div v-else class="secret-found">
                  🎉 发现隐藏歌曲！
                </div>
              </div>
            </template>
          </div>
        </div>

        <!-- 按键区 -->
        <div class="mp3-buttons">
          <button class="btn btn-prev" @click="pressPrev">⏮</button>
          <button 
            class="btn btn-play" 
            :class="{ 'btn-active': isPoweredOn && isPlaying }"
            @click="isPoweredOn ? togglePlay() : null"
            @mousedown.prevent="startLongPress"
            @mouseup="endLongPress"
            @mouseleave="endLongPress"
            @touchstart.prevent="startLongPress"
            @touchend="endLongPress"
            @touchcancel="endLongPress"
          >
            {{ !isPoweredOn ? '▶' : (isPlaying ? '⏸' : '▶') }}
          </button>
          <button class="btn btn-next" @click="pressNext">⏭</button>
        </div>

        <!-- 音量条 -->
        <div class="volume-bar">
          <span>🔊</span>
          <input type="range" min="0" max="100" v-model="mp3Volume" />
        </div>
      </div>

      <!-- ===== 宝藏 + 隐藏歌曲 ===== -->
      <div v-if="secretFound" class="treasure-reveal">
        <div class="treasure-card">
          <span class="treasure-emoji">📝</span>
          <div class="treasure-info">
            <span class="treasure-name">手抄歌词 · 不分手的恋爱</span>
            <span class="treasure-year">📅 2012年 · 被窝里单曲循环</span>
          </div>
          <button class="treasure-btn" @click="showDetail = !showDetail">
            {{ showDetail ? '收起' : '查看详情' }}
          </button>
          <div v-if="showDetail" class="treasure-detail">
            <p>"不知不觉不问 不痛不痒 多少的时光……"</p>
            <p class="treasure-memory">💭 宿舍熄灯后，钻进被窝，戴上耳机，把这首歌听到电池耗尽。</p>
          </div>
        </div>

        <!-- 隐藏歌曲 -->
        <div class="hidden-song-card">
          <span class="treasure-emoji">🌾</span>
          <div class="treasure-info">
            <span class="treasure-name">隐藏歌曲为：《稻香》</span>
            <span class="treasure-year">🎵 周杰伦 · 2008</span>
          </div>
          <button class="treasure-btn play-hidden-btn" @click="playDaoxiang">
            {{ isPlayingDaoxiang ? '🎵 播放中' : '▶ 播放' }}
          </button>
        </div>
      </div>

      <!-- 提示 -->
      <div class="clue-area">
        <div class="clue-icon">💡</div>
        <div class="clue-text">
          <span v-if="!isPoweredOn">长按 <strong>▶</strong> 开机</span>
          <span v-else-if="!isBootComplete">⏳ 加载中...</span>
          <span v-else-if="!secretFound">按 <strong>⏭</strong> 两次 进入隐藏文件夹</span>
          <span v-else style="color:#ffd700;">🎉 找到宝藏了！</span>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue'
import { useAudioPlayer } from '~/composables/useAudioPlayer'

const emit = defineEmits(['complete', 'unlock'])

// ===== 全局播放器 =====
const { isPlaying, volume, currentTime: globalTime, currentLyrics, currentSongIndex, currentSong: globalSong,
        playSongByIndex, togglePlay, updateVolume, formatTime, lyricsData,
        duration, getAudioElement, setOnEnded, clearOnEnded } = useAudioPlayer()

// ===== MP3 专用歌曲范围（index 2-4，不分手的恋爱/玫瑰花的葬礼/稻香） =====
const MP3_SONGS = [2, 3, 4]  // 不分手的恋爱 / 玫瑰花的葬礼 / 稻香

// ===== 歌词首句时间（用于前奏倒计时） =====
const firstLyricTime = computed(() => {
  const lyrics = lyricsData[currentSongIndex.value]
  if (!lyrics || lyrics.length === 0) return Infinity
  return lyrics[0].time
})

const switchMp3Song = (delta) => {
  const currentIdx = MP3_SONGS.indexOf(currentSongIndex.value)
  if (currentIdx < 0) {
    // 当前不在 MP3 范围，直接播放第一首
    playSongByIndex(MP3_SONGS[0])
    return
  }
  const nextIdx = (currentIdx + delta + MP3_SONGS.length) % MP3_SONGS.length
  playSongByIndex(MP3_SONGS[nextIdx])
}

// ===== MP3 页面歌词 =====
const hasLyrics = computed(() => !!(currentLyrics.value.curr))
const mp3Lyrics = computed(() => currentLyrics.value)

// ===== 快进快退 ±10 秒 =====
const skipTime = (seconds) => {
  if (!duration.value || duration.value <= 0) return
  const target = Math.max(0, Math.min(duration.value, globalTime.value + seconds))
  const audioEl = getAudioElement()
  if (audioEl) audioEl.currentTime = target
  if (navigator.vibrate) navigator.vibrate(5)
}

// ===== 本地 MP3 显示状态 =====
const mp3Volume = computed({
  get: () => Math.round(volume.value * 100),
  set: (v) => { volume.value = v / 100; updateVolume() }
})

const currentTimeDisplay = computed(() => formatTime(globalTime.value))

// 屏幕上显示的歌名（跟随全局歌单）
const currentSong = computed(() => {
  const s = globalSong.value
  if (!s) return ''
  return s.name
})
const currentArtist = computed(() => {
  const s = globalSong.value
  if (!s) return ''
  return s.year || ''
})

// 是否正在播放隐藏歌曲（稻香 index=4）
const isPlayingDaoxiang = computed(() => currentSongIndex.value === 4 && isPlaying.value)

// ===== 关卡状态 =====
const isPoweredOn = ref(false)
const isBootComplete = ref(false)
const bootProgress = ref(0)
const secretFound = ref(false)
const showDetail = ref(false)
const nextPressCount = ref(0)

// ===== 前奏倒计时 =====
const showCountdown = ref(false)
const countdownNum = ref(0)

// 根据音频播放时间驱动倒计时：首句前 3s 开始
watch(globalTime, (t) => {
  const firstTime = firstLyricTime.value
  if (!isPlaying.value || firstTime === Infinity) {
    showCountdown.value = false
    return
  }
  if (t >= firstTime) {
    // 歌词已开始，隐藏倒计时
    showCountdown.value = false
    return
  }
  if (t >= firstTime - 3) {
    showCountdown.value = true
    countdownNum.value = Math.ceil(firstTime - t)
  } else {
    showCountdown.value = false
  }
})

// 切歌或停止时复位
watch(isPlaying, (v) => { if (!v) { showCountdown.value = false } })

let bootTimer = null
let longPressTimer = null
let isLongPress = false

// ===== 长按开机 =====
const startLongPress = (e) => {
  if (isPoweredOn.value) return
  e.preventDefault()
  isLongPress = true
  longPressTimer = setTimeout(() => {
    if (isLongPress) powerOn()
  }, 1200)
}

const endLongPress = () => {
  isLongPress = false
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

const powerOn = () => {
  if (isPoweredOn.value) return
  isPoweredOn.value = true
  if (navigator.vibrate) navigator.vibrate(20)
  
  bootProgress.value = 0
  let progress = 0
  bootTimer = setInterval(() => {
    progress += Math.random() * 5 + 2
    if (progress >= 100) {
      progress = 100
      clearInterval(bootTimer)
      isBootComplete.value = true
      // 开机完成，播放"不分手的恋爱"（index=2）
      setTimeout(() => playSongByIndex(2), 300)
      if (navigator.vibrate) navigator.vibrate([30, 20])
    }
    bootProgress.value = progress
  }, 100)
}

// ===== 隐藏歌曲播放 =====
const playDaoxiang = () => {
  playSongByIndex(4)  // 稻香
}

// ===== 按键 =====
// 左键：MP3歌曲之间切上一首
const pressPrev = () => {
  if (!isBootComplete.value) return
  if (navigator.vibrate) navigator.vibrate(5)
  switchMp3Song(-1)
}

// 右键：未解锁时计数，解锁后在 MP3 歌曲之间切下一首
const pressNext = () => {
  if (!isBootComplete.value) return
  if (navigator.vibrate) navigator.vibrate(5)
  
  if (!secretFound.value) {
    nextPressCount.value++
    if (nextPressCount.value >= 2) {
      secretFound.value = true
      emit('unlock')
      if (navigator.vibrate) navigator.vibrate([30, 30, 30])
    }
  } else {
    switchMp3Song(1)
  }
}

// ===== 歌曲结束后在 MP3 三首歌之间循环 =====
onMounted(() => {
  setOnEnded(() => switchMp3Song(1))
})

onBeforeUnmount(() => {
  clearOnEnded()
})

// ===== 场景完成 =====
watch(secretFound, (val) => {
  if (val) setTimeout(() => emit('complete'), 800)
})

// ===== 重置（不动全局音频，只重置关卡状态） =====
const resetPuzzle = () => {
  isPoweredOn.value = false
  isBootComplete.value = false
  bootProgress.value = 0
  secretFound.value = false
  showDetail.value = false
  nextPressCount.value = 0
  if (bootTimer) clearInterval(bootTimer)
  // 重置倒计时
  showCountdown.value = false
  countdownNum.value = 0
}
defineExpose({ resetPuzzle })
</script>

<style scoped>
.mp3-container {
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
  max-width: 420px;
  background: linear-gradient(145deg, #2a1f16, #1a100a);
  border-radius: 32px;
  padding: 24px 20px 28px;
  box-shadow: 0 30px 80px rgba(0,0,0,0.8);
  border: 1px solid rgba(255,255,255,0.03);
  position: relative;
  z-index: 1;
}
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
.mp3-player {
  background: linear-gradient(145deg, #3a3a3a, #222);
  border-radius: 20px;
  padding: 20px 16px 16px;
  border: 1px solid #444;
  margin-bottom: 16px;
  transition: all 0.5s ease;
}
.mp3-player.mp3-on {
  border-color: rgba(78, 205, 196, 0.2);
}
.mp3-screen {
  background: linear-gradient(180deg, #1a2a1a, #0a1a0a);
  border-radius: 16px;
  padding: 16px 18px;
  min-height: 440px;
  width: 280px;
  margin: 0 auto 16px;
  border: 2px solid #444;
  box-shadow: inset 0 0 40px rgba(0,0,0,0.6);
  display: flex;
  align-items: center;
  justify-content: center;
}
.screen-content {
  display: flex;
  flex-direction: column;
  min-height: 400px;
  width: 100%;
}
.screen-off-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  gap: 6px;
}
.off-icon { font-size: 32px; opacity: 0.1; }
.off-hint { font-size: 12px; color: rgba(255,255,255,0.05); }
.screen-booting-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  gap: 8px;
}
.boot-text { font-size: 14px; color: rgba(255,255,255,0.1); }
.boot-bar { width: 80%; height: 4px; background: rgba(255,255,255,0.05); border-radius: 4px; overflow: hidden; }
.boot-fill { height: 100%; background: #4ecdc4; border-radius: 4px; transition: width 0.1s; }
.screen-on-state {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: center;
  justify-content: center;
  flex: 1;
}
.now-playing { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.song-icon { font-size: 20px; }
.song-name { font-size: 16px; font-weight: 600; color: rgba(255,255,255,0.15); }
.song-artist { font-size: 12px; color: rgba(255,255,255,0.05); }
.play-status { display: flex; justify-content: space-between; font-size: 12px; color: rgba(255,255,255,0.05); }
.folder-hint { font-size: 11px; color: rgba(255,215,0,0.1); margin-top: 4px; }
.secret-found { font-size: 14px; color: #ffd700; margin-top: 4px; font-weight: bold; }
/* MP3 屏幕内歌词 */
.mp3-lyrics {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  margin-top: 6px;
  padding: 4px 0;
  overflow: hidden;
}
.mp3-lyric-prev,
.mp3-lyric-next {
  font-size: 9px;
  color: rgba(255,255,255,0.04);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.mp3-lyric-curr {
  font-size: 13px;
  color: #4ecdc4;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  letter-spacing: 1px;
}
/* ===== 快进快退按钮 ===== */
.skip-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 8px;
  padding: 4px 0;
}
.skip-btn {
  background: rgba(78, 205, 196, 0.06);
  border: 1px solid rgba(78, 205, 196, 0.08);
  color: rgba(78, 205, 196, 0.4);
  font-size: 16px;
  width: 36px; height: 28px;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}
.skip-btn:hover {
  background: rgba(78, 205, 196, 0.12);
  color: #4ecdc4;
}
.skip-btn:active { transform: scale(0.9); }
.skip-label {
  font-size: 10px;
  color: rgba(255,255,255,0.05);
  letter-spacing: 1px;
}
.skip-divider {
  color: rgba(255,255,255,0.03);
  font-size: 12px;
}
.mp3-buttons {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-bottom: 12px;
}
.btn {
  background: none;
  border: none;
  color: #888;
  font-size: 28px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 50%;
  transition: all 0.15s;
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.btn:active { transform: scale(0.92); }
.btn-play {
  background: rgba(255,255,255,0.02);
  border: 2px solid rgba(255,255,255,0.02);
  font-size: 24px;
  color: #c4b8a8;
}
.btn-play.btn-active {
  border-color: rgba(78, 205, 196, 0.2);
  color: #4ecdc4;
}
.volume-bar {
  display: flex;
  align-items: center;
  gap: 10px;
}
.volume-bar input[type="range"] { flex: 1; accent-color: #4ecdc4; background: transparent; }
.treasure-reveal {
  animation: slideUp 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes slideUp {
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
}
.treasure-detail {
  width: 100%;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(255,255,255,0.03);
}
.treasure-detail p { font-size: 13px; color: rgba(255,255,255,0.4); line-height: 1.6; margin: 4px 0; }
.treasure-detail .treasure-memory { color: rgba(255,255,255,0.2); font-size: 12px; }
/* 隐藏歌曲卡片 */
.hidden-song-card {
  margin-top: 10px;
  background: linear-gradient(145deg, rgba(255,180,60,0.06), rgba(255,180,60,0.01));
  border: 1px solid rgba(255,180,60,0.12);
  border-radius: 16px;
  padding: 14px 16px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  animation: slideUp 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s backwards;
}
.play-hidden-btn {
  background: rgba(255,180,60,0.12) !important;
  color: #ffb43c !important;
  border: 1px solid rgba(255,180,60,0.2) !important;
}
.play-hidden-btn:hover {
  background: rgba(255,180,60,0.2) !important;
}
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
.clue-text { font-size: 13px; color: rgba(255,255,255,0.3); }
.clue-text strong { color: #ffd700; font-weight: 600; }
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
  letter-spacing: 2px;
}
.reset-btn:hover { color: rgba(255,255,255,0.2); border-color: rgba(255,255,255,0.06); }
/* ===== 前奏倒计时圆点 ===== */
/* reset-btn 样式已移至全局（top-left-bar 统一管理） */
.countdown-overlay {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
  padding: 20px 0;
  animation: fadeUp 0.4s ease;
}
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.countdown-dot {
  width: 64px; height: 64px;
  border-radius: 50%;
  background: rgba(78, 205, 196, 0.08);
  border: 2px solid rgba(78, 205, 196, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
}
.countdown-num {
  font-size: 28px;
  font-weight: 700;
  color: #4ecdc4;
  font-family: 'Courier New', monospace;
}
.dot-pulse {
  animation: dotPulse 1s ease-in-out infinite alternate;
}
@keyframes dotPulse {
  from {
    box-shadow: 0 0 0 0 rgba(78, 205, 196, 0.25), inset 0 0 10px rgba(78, 205, 196, 0.06);
    transform: scale(1);
  }
  to {
    box-shadow: 0 0 24px 8px rgba(78, 205, 196, 0.1), inset 0 0 18px rgba(78, 205, 196, 0.1);
    transform: scale(1.08);
  }
}
.countdown-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.08);
  letter-spacing: 4px;
}

@media (max-width: 480px) {
  .puzzle-wrapper { padding: 16px; }
  .puzzle-header h2 { font-size: 17px; }
  .mp3-player { padding: 16px 12px; }
  .btn { font-size: 22px; width: 48px; height: 48px; }
}
</style>
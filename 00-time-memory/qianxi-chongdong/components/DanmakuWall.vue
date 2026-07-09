<template>
  <div class="danmaku-container" :class="{ 'is-background': mode === 'background' }">
    <!-- 浮动弹幕层 -->
    <div class="danmaku-layer" v-if="flyingMessages.length > 0">
      <div
        v-for="dm in flyingMessages"
        :key="dm.key"
        class="danmaku-item"
        :style="{
          top: dm.top + '%',
          animationDuration: dm.duration + 's',
          color: dm.color,
          fontSize: mode === 'background' ? '13px' : '15px',
          opacity: mode === 'background' ? '0.3' : '0.7',
        }"
      >
        <span class="dm-avatar">{{ dm.avatar }}</span>
        <span class="dm-text">{{ dm.text }}</span>
      </div>
    </div>

    <!-- 留言墙按钮 -->
    <div v-if="mode === 'background' && !hideButton" class="danmaku-wall-btn" @click="$emit('openWall')">
      💬 查看留言墙
    </div>
  </div>
</template>

<script setup>
import { ref, onBeforeUnmount, watch } from 'vue'

const props = defineProps({
  mode: { type: String, default: 'fullscreen' },
  hideButton: { type: Boolean, default: false },
  messages: { type: Array, default: () => [] },
})

defineEmits(['openWall'])

const flyingMessages = ref([])
let timer = null

// 弹幕颜色和头像池
const COLORS = ['#ffd700','#e8ba5a','#c4a35a','#d4a76a','#f5d78a','#e0c080','#c8b878','#dcc090','#b8a060']
const AVATARS = ['💬','📝','💌','⭐','🌸','🎵','💭','✨','🕊️','📮']

// 固定轨道
const TRACK_COUNT = 10
const TOP_RANGE = [8, 82]
const STEP = (TOP_RANGE[1] - TOP_RANGE[0]) / TRACK_COUNT
const trackLastTime = new Array(TRACK_COUNT).fill(0)

// 获取最空闲轨道
function getIdleTrack() {
  const now = Date.now()
  let best = 0, maxGap = 0
  for (let i = 0; i < TRACK_COUNT; i++) {
    const gap = now - trackLastTime[i]
    if (gap > maxGap) { maxGap = gap; best = i }
  }
  trackLastTime[best] = now
  return best
}

// 生成单条弹幕
const createDanmakuItem = (msg) => {
  const idx = getIdleTrack()
  const text = msg.message || msg.content || ''
  const baseDuration = props.mode === 'background' ? 18 : 16
  return {
    key: `dm-${Date.now()}-${idx}`,
    text,
    avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    top: TOP_RANGE[0] + idx * STEP + STEP / 2,
    duration: baseDuration + text.length * 0.15,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  }
}

// 启动弹幕
const startDanmaku = (msgs) => {
  if (!msgs || msgs.length === 0) return
  const INTERVAL = props.mode === 'background' ? 5000 : 8000
  const pick = () => msgs[Math.floor(Math.random() * msgs.length)]
  const spawn = () => {
    flyingMessages.value = [...flyingMessages.value, createDanmakuItem(pick())].slice(-15)
  }
  spawn()
  timer = setInterval(spawn, INTERVAL)
}

const stopDanmaku = () => {
  if (timer) { clearInterval(timer); timer = null }
}

watch(() => props.messages, (val) => {
  stopDanmaku()
  flyingMessages.value = []
  trackLastTime.fill(0)
  if (val?.length) startDanmaku(val)
}, { immediate: true })

onBeforeUnmount(stopDanmaku)
</script>

<style scoped>
.danmaku-container {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  pointer-events: none; overflow: hidden; z-index: 0;
}

.danmaku-layer {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
}

.danmaku-item {
  position: absolute; left: 100%; white-space: nowrap;
  display: flex; align-items: center; gap: 6px;
  padding: 4px 14px; border-radius: 20px;
  background: rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 215, 0, 0.08);
  font-family: 'PingFang SC','Microsoft YaHei',sans-serif;
  pointer-events: none;
  text-shadow: 0 0 8px rgba(255, 215, 0, 0.1);
  animation: danmakuFly linear forwards;
}
.dm-avatar { font-size: 12px; flex-shrink: 0; }
.dm-text { overflow: hidden; text-overflow: ellipsis; max-width: 250px; letter-spacing: 1px; }

@keyframes danmakuFly {
  to { transform: translateX(calc(-100vw - 100%)); }
}

.is-background .danmaku-item {
  background: rgba(0, 0, 0, 0.2);
  border-color: rgba(255, 215, 0, 0.04);
}

.danmaku-wall-btn {
  position: fixed; bottom: 100px; left: 50%; transform: translateX(-50%);
  pointer-events: auto; z-index: 10;
  background: rgba(0, 0, 0, 0.55); backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 215, 0, 0.1);
  color: rgba(255, 215, 0, 0.6);
  padding: 8px 24px; border-radius: 30px;
  font-size: 13px; letter-spacing: 2px; cursor: pointer;
  transition: all 0.3s;
  font-family: 'PingFang SC','Microsoft YaHei',sans-serif;
}
.danmaku-wall-btn:hover {
  background: rgba(0, 0, 0, 0.7); color: #ffd700;
  border-color: rgba(255, 215, 0, 0.25);
  box-shadow: 0 4px 30px rgba(255, 215, 0, 0.08);
}
</style>

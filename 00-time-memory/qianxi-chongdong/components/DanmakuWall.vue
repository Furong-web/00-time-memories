<template>
  <div class="danmaku-container" :class="{ 'is-background': mode === 'background' }">
    <!-- 浮动弹幕层 -->
    <div class="danmaku-layer" v-if="flyingMessages.length > 0">
      <div
        v-for="dm in flyingMessages"
        :key="dm.key"
        class="danmaku-item"
        :class="dm.className || ''"
        :style="{
          top: dm.top + '%',
          animationDuration: dm.duration + 's',
          animationDelay: dm.delay + 's',
          color: dm.color,
          fontSize: mode === 'background' ? '13px' : '15px',
          opacity: mode === 'background' ? '0.3' : '0.7',
        }"
      >

    <!-- hhh -->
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
  mode: {
    type: String,
    default: 'fullscreen', // 'background' | 'fullscreen'
  },
  hideButton: {
    type: Boolean,
    default: false,
  },
  messages: {
    type: Array,
    default: () => [],
  },
})

defineEmits(['openWall'])

// ===== 弹幕数据 =====
const flyingMessages = ref([])
let timer = null

// 弹幕颜色调色板（复古暖色调）
const COLORS = [
  '#ffd700', '#e8ba5a', '#c4a35a',
  '#d4a76a', '#f5d78a', '#e0c080',
  '#c8b878', '#dcc090', '#b8a060',
]

const AVATARS = ['💬', '📝', '💌', '⭐', '🌸', '🎵', '💭', '✨', '🕊️', '📮']

// ===== 固定轨道（10条互不重叠的水平线） =====
const TRACK_COUNT = 10
const TRACK_TOP_RANGE = [8, 82]  // 8%~82% 高度范围
const TRACK_STEP = (TRACK_TOP_RANGE[1] - TRACK_TOP_RANGE[0]) / TRACK_COUNT

// 每条轨道最后一条弹幕的生成时间戳（用于间隔控制）
const trackLastTime = new Array(TRACK_COUNT).fill(0)

// 获取当前空闲轨道（距上次生成最久的）
function getIdleTrack() {
  const now = Date.now()
  let idleIdx = 0
  let maxGap = 0
  for (let i = 0; i < TRACK_COUNT; i++) {
    const gap = now - trackLastTime[i]
    if (gap > maxGap) {
      maxGap = gap
      idleIdx = i
    }
  }
  trackLastTime[idleIdx] = now
  return idleIdx
}

// ===== 生成单条弹幕（放入空闲轨道） =====
const createDanmakuItem = (msg) => {
  const trackIdx = getIdleTrack()
  const top = TRACK_TOP_RANGE[0] + trackIdx * TRACK_STEP + TRACK_STEP / 2

  // 弹幕越长，飞得越慢（保证所有弹幕横向停留时间相近）
  const text = msg.message || msg.content || ''
  const textLen = text.length
  const baseDuration = props.mode === 'background' ? 18 : 16
  const duration = baseDuration + textLen * 0.15

  return {
    key: `dm-${Date.now()}-${trackIdx}`,
    text,
    avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
    top,
    duration,
    delay: 0,           // 无延迟，立即出发
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    trackIdx,           // 记录轨道，用于清理
  }
}

// ===== 持续生成弹幕（每次只出1条） =====
const startDanmaku = (msgs) => {
  if (!msgs || msgs.length === 0) return

  // 背景模式：12秒一条；全屏模式：8秒一条
  const INTERVAL = props.mode === 'background' ? 12000 : 8000

  const pickRandom = () => msgs[Math.floor(Math.random() * msgs.length)]

  const spawn = () => {
    const newItem = createDanmakuItem(pickRandom())
    flyingMessages.value = [...flyingMessages.value, newItem]

    // 每轨道最多保留1条（新弹幕会自动覆盖旧轨道弹幕的视觉效果）
    // 但为了动画不中断，保留最多15条
    if (flyingMessages.value.length > 15) {
      flyingMessages.value = flyingMessages.value.slice(-15)
    }
  }

  spawn()
  timer = setInterval(spawn, INTERVAL)
}

const stopDanmaku = () => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

// ===== 监听消息变化 =====
watch(() => props.messages, (newVal) => {
  stopDanmaku()
  flyingMessages.value = []
  trackLastTime.fill(0)
  if (newVal && newVal.length > 0) {
    startDanmaku(newVal)
  }
}, { immediate: true })

onBeforeUnmount(() => {
  stopDanmaku()
})
</script>

<style scoped>
/* ===== 容器 ===== */
.danmaku-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.danmaku-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

/* ===== 弹幕项 ===== */
.danmaku-item {
  position: absolute;
  left: 100%;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 14px;
  border-radius: 20px;
  background: rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 215, 0, 0.08);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  pointer-events: none;
  text-shadow: 0 0 8px rgba(255, 215, 0, 0.1);
  animation: danmakuFly linear forwards;
}

.dm-avatar {
  font-size: 12px;
  flex-shrink: 0;
}

.dm-text {
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 250px;
  letter-spacing: 1px;
}

@keyframes danmakuFly {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(calc(-100vw - 100%));
  }
}

/* ===== 背景模式微调 ===== */
.is-background .danmaku-item {
  background: rgba(0, 0, 0, 0.2);
  border-color: rgba(255, 215, 0, 0.04);
}

/* ===== 留言墙入口按钮 ===== */
.danmaku-wall-btn {
  position: fixed;
  bottom: 100px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: auto;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 215, 0, 0.1);
  color: rgba(255, 215, 0, 0.6);
  padding: 8px 24px;
  border-radius: 30px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  z-index: 10;
  letter-spacing: 2px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.danmaku-wall-btn:hover {
  background: rgba(0, 0, 0, 0.7);
  color: #ffd700;
  border-color: rgba(255, 215, 0, 0.25);
  box-shadow: 0 4px 30px rgba(255, 215, 0, 0.08);
}
</style>

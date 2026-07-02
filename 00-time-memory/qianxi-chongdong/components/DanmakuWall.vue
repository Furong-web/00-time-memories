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
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'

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

// ===== 生成弹幕项 =====
const createDanmakuItem = (msg, i) => ({
  key: `dm-${Date.now()}-${i}`,
  text: msg.message || msg.content || '',
  avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
  top: 5 + Math.random() * 80,       // 5%~85% 高度范围
  duration: props.mode === 'background' ? 8 + Math.random() * 8 : 6 + Math.random() * 8,
  delay: Math.random() * 2,
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
})

// ===== 持续生成弹幕（随机取消息） =====
const startDanmaku = (msgs) => {
  if (!msgs || msgs.length === 0) return

  const BATCH = props.mode === 'background' ? 3 : 4
  const INTERVAL = props.mode === 'background' ? 3500 : 2500

  const pickRandom = () => msgs[Math.floor(Math.random() * msgs.length)]

  const spawn = () => {
    const newItems = []
    for (let i = 0; i < BATCH; i++) {
      newItems.push(createDanmakuItem(pickRandom(), i))
    }
    flyingMessages.value = [...flyingMessages.value.slice(-20), ...newItems]

    // 清理旧的
    if (flyingMessages.value.length > 30) {
      flyingMessages.value = flyingMessages.value.slice(-25)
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

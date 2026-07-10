<template>
  <div class="gfb">
    <!-- ===== 加载中 ===== -->
    <div v-if="loading" class="gfb-loading">
      <div class="gfb-loading-spinner"></div>
      <span class="gfb-loading-text">正在加载森林冰火人...</span>
      <span class="gfb-loading-hint">🔥❄️ 双人合作经典小游戏</span>
    </div>

      <!-- ===== 游戏主体 ===== -->
      <div class="gfb-game-wrapper" :class="{ 'gfb-expanded': isExpanded }" :style="wrapperStyle">
      <!-- 顶部工具栏 -->
      <div class="gfb-toolbar">
        <span class="gfb-toolbar-title">🎮 森林冰火人</span>
        <div class="gfb-toolbar-actions">
          <button
            class="gfb-tb-btn gfb-zoom-btn"
            @click="zoomOut"
            title="缩小"
          >
            -
          </button>
          <span class="gfb-zoom-val">{{ zoomLevel }}x</span>
          <button
            class="gfb-tb-btn gfb-zoom-btn"
            @click="zoomIn"
            title="放大"
          >
            +
          </button>
          <button
            class="gfb-tb-btn gfb-zoom-btn"
            @click="resetZoom"
            title="重置"
          >
            ↔
          </button>
          <button
            class="gfb-tb-btn"
            @click="toggleExpand"
            :title="isExpanded ? '退出放大' : '放大全屏'"
          >
            <span v-if="isExpanded">↙️ 还原</span>
            <span v-else>⛶ 放大</span>
          </button>
          <button
            class="gfb-tb-btn gfb-tb-done"
            @click="onManualComplete"
            title="我已通关"
          >
            ✓ 通关
          </button>
        </div>
      </div>

      <!-- iframe   写死的外部游戏链接被绑定到ifram的src上 -->
      <iframe
        ref="iframeRef"
        :src="gameUrl"
        class="gfb-iframe"
        allowfullscreen
        allow="fullscreen; autoplay; gamepad; clipboard-write"
        loading="lazy"
        title="森林冰火人 - Fireboy and Watergirl"
        @load="onIframeLoad"
      ></iframe>
    </div>

    <!-- ===== 放大后的遮罩背景（点击退出） ===== -->
    <div v-if="isExpanded" class="gfb-expand-backdrop" @click="toggleExpand"></div>

    <!-- ===== 通关提示 ===== -->
    <div v-if="showCompleteTip" class="gfb-complete-tip">
      <span>🎉 已记录通关！</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const emit = defineEmits(['complete', 'expand-change'])

// ===== 游戏地址 ===== 写死的外部链接
const gameUrl = 'https://luoxiaobin.github.io/fireboy_watergirl_web/'

// ===== 状态 =====
const loading = ref(true)
const isExpanded = ref(false)
const showCompleteTip = ref(false)
const iframeRef = ref(null)
const zoomLevel = ref(1)

// ===== 缩放样式 =====
const wrapperStyle = computed(() => {
  const z = zoomLevel.value
  if (z === 1) return {}
  return { '--zoom': z }
})

// ===== 缩放操作 =====
const zoomIn = () => {
  zoomLevel.value = Math.round((Math.min(zoomLevel.value + 0.2, 2.0)) * 10) / 10
}
const zoomOut = () => {
  zoomLevel.value = Math.round((Math.max(zoomLevel.value - 0.2, 0.6)) * 10) / 10
}
const resetZoom = () => {
  zoomLevel.value = 1
}

// ===== iframe 加载完成 =====
const onIframeLoad = () => {
  loading.value = false
}

// ===== 放大 / 还原 =====
const toggleExpand = () => {
  isExpanded.value = !isExpanded.value
  emit('expand-change', isExpanded.value)

  // 展开后尝试聚焦 iframe，让键盘输入生效
  if (isExpanded.value) {
    setTimeout(() => {
      try {
        iframeRef.value?.contentWindow?.focus()
        iframeRef.value?.focus()
      } catch (_) { /* 跨域可能失败，忽略 */ }
    }, 300)
  }
}

// ===== ESC 退出放大 =====
const onKeyDown = (e) => {
  if (e.key === 'Escape' && isExpanded.value) {
    isExpanded.value = false
    emit('expand-change', false)
  }
}

// ===== 手动通关 =====
const onManualComplete = () => {
  showCompleteTip.value = true
  emit('complete')
  setTimeout(() => {
    showCompleteTip.value = false
  }, 2000)
}

// ===== 生命周期 =====
onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<style scoped>
/* ==================== 容器 ==================== */
.gfb {
  width: 100%;
  height: 100%;
  flex: 1 1 auto;
  position: relative;
  overflow: auto;
  background: #0a0a0a;
  display: block;
}

/* ==================== 加载状态 ==================== */
.gfb-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: rgba(255, 255, 255, 0.5);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.gfb-loading-spinner {
  width: 28px;
  height: 28px;
  border: 3px solid rgba(255, 255, 255, 0.1);
  border-top-color: #ff6b35;
  border-right-color: #4ecdc4;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.gfb-loading-text {
  font-size: 13px;
  letter-spacing: 1px;
}

.gfb-loading-hint {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.2);
}

/* ==================== 游戏容器 ==================== */
.gfb-game-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 1;
  transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  zoom: var(--zoom, 1);
}

@supports not (zoom: 1) {
  .gfb-game-wrapper {
    transform: scale(var(--zoom, 1));
    transform-origin: 0 0;
  }
}

/* ===== 放大状态 ===== */
.gfb-expanded {
  position: fixed;
  top: 5vh;
  left: 5vw;
  width: 90vw;
  height: 86vh;
  z-index: 9999;
  border-radius: 12px;
  overflow: hidden;
  box-shadow:
    0 0 0 2px rgba(78, 205, 196, 0.15),
    0 20px 80px rgba(0, 0, 0, 0.7),
    0 0 120px rgba(78, 205, 196, 0.08);
  animation: expandIn 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}

@supports not (zoom: 1) {
  .gfb-expanded {
    transform: none;
  }
}

@keyframes expandIn {
  from {
    opacity: 0;
    transform: scale(0.85);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* 放大遮罩 */
.gfb-expand-backdrop {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(6px);
  z-index: 9998;
  animation: fadeBackdrop 0.3s ease;
}

@keyframes fadeBackdrop {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* ==================== 顶部工具栏 ==================== */
.gfb-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 10px;
  background: linear-gradient(180deg, #1a1a2e, #111122);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
  user-select: none;
}

.gfb-toolbar-title {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 1px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.gfb-toolbar-actions {
  display: flex;
  gap: 4px;
  align-items: center;
}

.gfb-tb-btn {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.45);
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  white-space: nowrap;
  display: flex;
  align-items: center;
  gap: 3px;
}

.gfb-tb-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.7);
}

.gfb-zoom-btn {
  padding: 2px 6px;
  font-size: 13px;
  font-weight: 600;
  min-width: 24px;
  justify-content: center;
}

.gfb-zoom-val {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.3);
  min-width: 28px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.gfb-tb-done {
  color: rgba(78, 205, 196, 0.5);
  border-color: rgba(78, 205, 196, 0.12);
}

.gfb-tb-done:hover {
  color: #4ecdc4;
  background: rgba(78, 205, 196, 0.08);
  border-color: rgba(78, 205, 196, 0.25);
}

/* ==================== iframe ==================== */
.gfb-iframe {
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  border: none;
  background: #000;
}

/* ==================== 通关提示 ==================== */
.gfb-complete-tip {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.85);
  color: #ffd700;
  padding: 10px 24px;
  border-radius: 20px;
  font-size: 14px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  letter-spacing: 2px;
  pointer-events: none;
  z-index: 10;
  animation: tipPop 2s ease forwards;
  border: 1px solid rgba(255, 215, 0, 0.15);
}

@keyframes tipPop {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
  15% { opacity: 1; transform: translate(-50%, -50%) scale(1.05); }
  30% { transform: translate(-50%, -50%) scale(1); }
  80% { opacity: 1; }
  100% { opacity: 0; transform: translate(-50%, -60%); }
}
</style>

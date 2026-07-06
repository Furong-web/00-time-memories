/**
 * 移动端触控系统 composable
 * 手势识别：轻按、长按、滑动、旋转、双指缩放
 * 适配《The Room》风格触屏逻辑
 */
import { ref, onMounted, onUnmounted } from 'vue'

// === 导出手势事件名称常量 ===
export const GESTURE = {
  TAP: 'tap',
  LONG_PRESS: 'longpress',
  SWIPE_UP: 'swipeup',
  SWIPE_DOWN: 'swipedown',
  SWIPE_LEFT: 'swipeleft',
  SWIPE_RIGHT: 'swiperight',
  ROTATE: 'rotate',
  PINCH: 'pinch',
  PAN: 'pan',
}

// === 震动反馈 ===
export function triggerHaptic(pattern = 10) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern)
  }
}

// 预定义震动模式
export const HAPTIC = {
  LIGHT: 8,                    // 轻触反馈
  MEDIUM: [15, 30, 15],        // 中等反馈
  HEAVY: [30, 50, 30],         // 重反馈
  SUCCESS: [20, 30, 20, 30, 20], // 成功
  ERROR: [50, 30, 50],         // 错误
  CLICK: 6,                    // 点击
  TOGGLE: 10,                  // 开关
}

/**
 * 创建触控区域
 * @param {Object} options
 * @param {number} options.hitArea - 热区扩大倍数（默认 1.5）
 * @param {Function} options.onGesture - 手势回调 (gesture, data)
 * @param {Function} options.onPinch - 缩放回调 (scale)
 * @param {Function} options.onRotate - 旋转回调 (angle)
 * @param {Function} options.onPan - 平移/转视角回调 (dx, dy)
 * @returns {Object} refs: touchArea, isTouching, scale, rotation, panX, panY
 */
export function useTouchControls(options = {}) {
  const {
    hitArea = 1.5,
    onGesture = null,
    onPinch = null,
    onRotate = null,
    onPan = null,
  } = options

  const isTouching = ref(false)
  const scale = ref(1)
  const rotation = ref(0)
  const panX = ref(0)
  const panY = ref(0)

  // 内部状态
  let touchStartTime = 0
  let touchStartPos = { x: 0, y: 0 }
  let lastTapTime = 0
  let longPressTimer = null
  let isLongPress = false
  let isSwiping = false

  // 双指状态
  let lastPinchDist = 0
  let lastPinchAngle = 0
  let lastPinchCenter = { x: 0, y: 0 }

  // 单指拖拽
  let lastPanPos = { x: 0, y: 0 }

  const MIN_PINCH_DIST = 10
  const MIN_SWIPE_DIST = 30
  const LONG_PRESS_DURATION = 500
  const DOUBLE_TAP_DELAY = 300

  function getTouchCenter(touches) {
    if (touches.length === 1) return { x: touches[0].clientX, y: touches[0].clientY }
    const cx = (touches[0].clientX + touches[1].clientX) / 2
    const cy = (touches[0].clientY + touches[1].clientY) / 2
    return { x: cx, y: cy }
  }

  function getPinchDist(touches) {
    if (touches.length < 2) return 0
    const dx = touches[0].clientX - touches[1].clientX
    const dy = touches[0].clientY - touches[1].clientY
    return Math.sqrt(dx * dx + dy * dy)
  }

  function getPinchAngle(touches) {
    if (touches.length < 2) return 0
    const dx = touches[1].clientX - touches[0].clientX
    const dy = touches[1].clientY - touches[0].clientY
    return Math.atan2(dy, dx) * (180 / Math.PI)
  }

  function handleTouchStart(e) {
    if (e.touches.length > 2) return
    isTouching.value = true
    const now = Date.now()
    touchStartTime = now
    touchStartPos = getTouchCenter(e.touches)
    lastPanPos = { ...touchStartPos }
    isLongPress = false
    isSwiping = false

    if (e.touches.length === 1) {
      // 启动长按检测
      longPressTimer = setTimeout(() => {
        isLongPress = true
        triggerHaptic(HAPTIC.MEDIUM)
        if (onGesture) onGesture(GESTURE.LONG_PRESS, { x: touchStartPos.x, y: touchStartPos.y })
      }, LONG_PRESS_DURATION)
    }

    if (e.touches.length === 2) {
      clearTimeout(longPressTimer)
      lastPinchDist = getPinchDist(e.touches)
      lastPinchAngle = getPinchAngle(e.touches)
      lastPinchCenter = getTouchCenter(e.touches)
    }
  }

  function handleTouchMove(e) {
    e.preventDefault()
    if (e.touches.length > 2) return

    if (e.touches.length === 2) {
      clearTimeout(longPressTimer)
      // === 双指操作 ===
      const dist = getPinchDist(e.touches)
      const angle = getPinchAngle(e.touches)
      const center = getTouchCenter(e.touches)

      // 缩放
      if (lastPinchDist > MIN_PINCH_DIST) {
        const delta = dist / lastPinchDist
        const newScale = Math.max(0.3, Math.min(5, scale.value * delta))
        if (Math.abs(delta - 1) > 0.02) {
          scale.value = newScale
          if (onPinch) onPinch(newScale, center)
        }
      }

      // 旋转
      const angleDelta = angle - lastPinchAngle
      if (Math.abs(angleDelta) > 1) {
        rotation.value += angleDelta
        if (onRotate) onRotate(rotation.value, angleDelta)
      }

      lastPinchDist = dist
      lastPinchAngle = angle

      // 双指拖拽平移
      const dx = center.x - lastPinchCenter.x
      const dy = center.y - lastPinchCenter.y
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        panX.value += dx
        panY.value += dy
        if (onPan) onPan(dx, dy)
      }
      lastPinchCenter = center
      return
    }

    // === 单指操作 ===
    if (e.touches.length === 1) {
      const pos = getTouchCenter(e.touches)
      const dx = pos.x - lastPanPos.x
      const dy = pos.y - lastPanPos.y
      const totalDx = pos.x - touchStartPos.x
      const totalDy = pos.y - touchStartPos.y

      // 检测滑动
      if (!isSwiping && (Math.abs(totalDx) > MIN_SWIPE_DIST || Math.abs(totalDy) > MIN_SWIPE_DIST)) {
        isSwiping = true
        clearTimeout(longPressTimer)
        // 判定方向
        if (Math.abs(totalDx) > Math.abs(totalDy)) {
          if (onGesture) onGesture(totalDx > 0 ? GESTURE.SWIPE_RIGHT : GESTURE.SWIPE_LEFT, { dx: totalDx, dy: totalDy })
        } else {
          if (onGesture) onGesture(totalDy > 0 ? GESTURE.SWIPE_DOWN : GESTURE.SWIPE_UP, { dx: totalDx, dy: totalDy })
        }
      }

      // 视角旋转（类似 The Room 的单指转动物体）
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        panX.value += dx
        panY.value += dy
        if (onPan) onPan(dx, dy)
      }
      lastPanPos = pos
    }
  }

  function handleTouchEnd(e) {
    clearTimeout(longPressTimer)
    isTouching.value = false
    lastPinchDist = 0

    const elapsed = Date.now() - touchStartTime

    // 检测双击
    if (elapsed < DOUBLE_TAP_DELAY) {
      const now = Date.now()
      if (now - lastTapTime < DOUBLE_TAP_DELAY) {
        triggerHaptic(HAPTIC.LIGHT)
        if (onGesture) onGesture('doubletap', { x: touchStartPos.x, y: touchStartPos.y })
        lastTapTime = 0
        return
      }
      lastTapTime = now
    }

    // 检测单击（非长按、非滑动）
    if (!isLongPress && !isSwiping && elapsed < 300) {
      triggerHaptic(HAPTIC.CLICK)
      if (onGesture) onGesture(GESTURE.TAP, { x: touchStartPos.x, y: touchStartPos.y })
    }
  }

  function handleTouchCancel() {
    clearTimeout(longPressTimer)
    isTouching.value = false
    lastPinchDist = 0
  }

  // 重置
  function resetView() {
    scale.value = 1
    rotation.value = 0
    panX.value = 0
    panY.value = 0
  }

  return {
    isTouching,
    scale,
    rotation,
    panX,
    panY,
    resetView,
    handlers: {
      touchstart: handleTouchStart,
      touchmove: handleTouchMove,
      touchend: handleTouchEnd,
      touchcancel: handleTouchCancel,
    },
  }
}

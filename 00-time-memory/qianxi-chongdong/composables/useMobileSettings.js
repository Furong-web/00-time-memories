/**
 * 移动端设置 composable
 * 画质档位、音量分轨、夜间模式、屏幕方向、自动省电
 */
import { ref, watch, computed } from 'vue'

const STORAGE_KEY = 'qianxi_mobile_settings'

// 全局单例
const _state = ref({
  // 画质
  quality: 'standard', // 'smooth' | 'standard' | 'hd'
  // 音量分轨 (0-100)
  volume: {
    bgm: 70,
    song: 80,
    sfx: 80,
    voice: 70,
  },
  // 夜间模式
  nightMode: false,
  nightModeIntensity: 70, // 暖色调强度
  // 屏幕方向
  screenOrientation: 'auto', // 'auto' | 'portrait' | 'landscape'
  // 自动省电
  autoPause: true,
  idlePowerSave: true,
  idleTimeout: 60, // 秒后进入省电
  // 触控
  hapticFeedback: true,
  hitAreaMultiplier: 1.5,
  // 显示
  showFps: false,
  showDebug: false,
})

const _initialized = ref(false)

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      Object.assign(_state.value, saved)
    }
  } catch {}
  _initialized.value = true
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_state.value))
  } catch {}
}

export function useMobileSettings() {
  if (!_initialized.value) loadSettings()

  const settings = _state

  // 计算属性
  const qualityLabel = computed(() => {
    const map = { smooth: '流畅', standard: '标准', hd: '高清' }
    return map[settings.value.quality] || '标准'
  })

  const isNightMode = computed(() => settings.value.nightMode)

  // 设置画质
  function setQuality(q) {
    if (['smooth', 'standard', 'hd'].includes(q)) {
      settings.value.quality = q
      applyQuality(q)
      saveSettings()
    }
  }

  // 切换画质
  function cycleQuality() {
    const levels = ['smooth', 'standard', 'hd']
    const idx = levels.indexOf(settings.value.quality)
    const next = levels[(idx + 1) % levels.length]
    setQuality(next)
  }

  // 应用画质
  function applyQuality(q) {
    const root = document.documentElement
    root.setAttribute('data-quality', q)
    if (q === 'smooth') {
      root.style.setProperty('--scene-scale', '0.7')
      root.style.setProperty('--texture-resolution', '256')
      root.style.setProperty('--particle-count', '50')
    } else if (q === 'standard') {
      root.style.setProperty('--scene-scale', '1')
      root.style.setProperty('--texture-resolution', '512')
      root.style.setProperty('--particle-count', '100')
    } else {
      root.style.setProperty('--scene-scale', '1')
      root.style.setProperty('--texture-resolution', '1024')
      root.style.setProperty('--particle-count', '200')
    }
  }

  // 设置夜间模式
  function toggleNightMode() {
    settings.value.nightMode = !settings.value.nightMode
    applyNightMode(settings.value.nightMode)
    saveSettings()
  }

  function applyNightMode(enabled) {
    const root = document.documentElement
    if (enabled) {
      root.setAttribute('data-night-mode', 'true')
      root.style.setProperty('--night-filter', `sepia(0.3) brightness(0.85) saturate(0.8) hue-rotate(15deg)`)
      root.style.setProperty('--night-bg', 'rgba(255, 180, 100, 0.08)')
    } else {
      root.removeAttribute('data-night-mode')
      root.style.removeProperty('--night-filter')
      root.style.removeProperty('--night-bg')
    }
  }

  // 音量控制
  function setVolumeChannel(channel, value) {
    if (settings.value.volume[channel] !== undefined) {
      settings.value.volume[channel] = Math.max(0, Math.min(100, value))
      saveSettings()
    }
  }

  function getVolume(channel) {
    return settings.value.volume[channel] || 0
  }

  // 屏幕方向
  function setScreenOrientation(orientation) {
    settings.value.screenOrientation = orientation
    applyScreenOrientation(orientation)
    saveSettings()
  }

  function applyScreenOrientation(orientation) {
    if (typeof screen !== 'undefined' && screen.orientation && screen.orientation.lock) {
      try {
        if (orientation === 'portrait') {
          screen.orientation.lock('portrait-primary').catch(() => {})
        } else if (orientation === 'landscape') {
          screen.orientation.lock('landscape-primary').catch(() => {})
        } else {
          screen.orientation.unlock().catch(() => {})
        }
      } catch {}
    }
  }

  // 触控反馈开关
  function toggleHaptic() {
    settings.value.hapticFeedback = !settings.value.hapticFeedback
    saveSettings()
  }

  // 省电模式
  let idleTimer = null
  function startIdleMonitor() {
    if (!settings.value.idlePowerSave) return
    let lastActivity = Date.now()

    function onActivity() {
      lastActivity = Date.now()
      document.body.classList.remove('idle-power-save')
    }

    function checkIdle() {
      if (!settings.value.idlePowerSave) return
      if (Date.now() - lastActivity > settings.value.idleTimeout * 1000) {
        document.body.classList.add('idle-power-save')
      }
    }

    const events = ['touchstart', 'touchmove', 'click', 'scroll', 'mousemove']
    events.forEach(ev => document.addEventListener(ev, onActivity, { passive: true }))

    idleTimer = setInterval(checkIdle, 10000)

    return () => {
      events.forEach(ev => document.removeEventListener(ev, onActivity))
      clearInterval(idleTimer)
    }
  }

  // 后台自动暂停检测
  let visibilityHandler = null
  function setupAutoPause(onPause, onResume) {
    if (!settings.value.autoPause) return
    visibilityHandler = () => {
      if (document.hidden) {
        if (onPause) onPause()
      } else {
        if (onResume) onResume()
      }
    }
    document.addEventListener('visibilitychange', visibilityHandler)
    return () => document.removeEventListener('visibilitychange', visibilityHandler)
  }

  // 重置设置到默认
  function resetSettings() {
    localStorage.removeItem(STORAGE_KEY)
    // 重新加载默认值
    _state.value = {
      quality: 'standard',
      volume: { bgm: 70, song: 80, sfx: 80, voice: 70 },
      nightMode: false,
      nightModeIntensity: 70,
      screenOrientation: 'auto',
      autoPause: true,
      idlePowerSave: true,
      idleTimeout: 60,
      hapticFeedback: true,
      hitAreaMultiplier: 1.5,
      showFps: false,
      showDebug: false,
    }
    applyQuality('standard')
    applyNightMode(false)
    saveSettings()
  }

  return {
    settings,
    qualityLabel,
    isNightMode,
    setQuality,
    cycleQuality,
    toggleNightMode,
    setVolumeChannel,
    getVolume,
    setScreenOrientation,
    toggleHaptic,
    startIdleMonitor,
    setupAutoPause,
    resetSettings,
  }
}

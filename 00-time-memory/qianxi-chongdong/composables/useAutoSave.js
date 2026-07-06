/**
 * 自动存档 composable
 * 解锁宝藏时自动保存云端 + 本地双存档
 * 支持进度迁移（换设备）
 */
import { ref, computed } from 'vue'

const STORAGE_KEY = 'qianxi_autosave'
const DEVICE_ID_KEY = 'qianxi_device_id'

// 生成唯一设备 ID
function getDeviceId() {
  if (typeof localStorage === 'undefined') return 'unknown'
  let id = localStorage.getItem(DEVICE_ID_KEY)
  if (!id) {
    id = 'device_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
    localStorage.setItem(DEVICE_ID_KEY, id)
  }
  return id
}

export function useAutoSave() {
  const lastSaveTime = ref(null)
  const saveCount = ref(0)
  const isSyncing = ref(false)

  const deviceId = getDeviceId()

  // 本地存档
  function saveToLocal(data) {
    try {
      const saveData = {
        ...data,
        deviceId,
        savedAt: new Date().toISOString(),
        version: 1,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData))
      lastSaveTime.value = saveData.savedAt
      saveCount.value++
      return true
    } catch (e) {
      console.warn('本地存档失败:', e.message)
      return false
    }
  }

  // 读取本地存档
  function loadFromLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  // 云端存档
  async function saveToCloud(data) {
    isSyncing.value = true
    try {
      const res = await $fetch('/api/progress', {
        method: 'POST',
        body: {
          userId: data.userId || 'anonymous',
          level: data.currentLevel || 0,
          unlockedItem: data.lastScene || 0,
          autoSaveData: JSON.stringify(data),
          deviceId,
        },
      })
      return res.success
    } catch (e) {
      console.warn('云端存档失败:', e.message)
      return false
    } finally {
      isSyncing.value = false
    }
  }

  // 从云端加载
  async function loadFromCloud(userId) {
    isSyncing.value = true
    try {
      const res = await $fetch('/api/progress', {
        query: { userId },
      })
      if (res.success && res.data && res.data.autoSaveData) {
        return JSON.parse(res.data.autoSaveData)
      }
      return null
    } catch (e) {
      console.warn('云端加载失败:', e.message)
      return null
    } finally {
      isSyncing.value = false
    }
  }

  // === 主存档接口 ===
  async function autoSave(data) {
    // 总是保存到本地
    saveToLocal(data)
    // 尝试保存到云端（失败不影响）
    if (data.userId && data.userId !== 'anonymous') {
      saveToCloud(data).catch(() => {})
    }
  }

  // 场景解锁时自动存档
  async function onSceneUnlock(sceneIndex, userId, completed) {
    const data = {
      userId: userId || 'anonymous',
      currentLevel: sceneIndex + 1,
      lastScene: sceneIndex,
      completed: completed || [],
      deviceId,
    }
    await autoSave(data)
    triggerHaptic?.()
  }

  // 从存档恢复
  async function restore(userId) {
    // 优先从本地恢复
    const local = loadFromLocal()
    if (local) return local

    // 从云端恢复
    if (userId) {
      const cloud = await loadFromCloud(userId)
      if (cloud) {
        // 同步到本地
        saveToLocal(cloud)
        return cloud
      }
    }
    return null
  }

  // 导出/导入存档（迁移用）
  function exportSave() {
    const data = loadFromLocal()
    if (!data) return null
    return btoa(JSON.stringify(data))
  }

  function importSave(encoded) {
    try {
      const data = JSON.parse(atob(encoded))
      return saveToLocal(data)
    } catch {
      return false
    }
  }

  return {
    lastSaveTime,
    saveCount,
    isSyncing,
    autoSave,
    onSceneUnlock,
    restore,
    exportSave,
    importSave,
  }
}

// 震动辅助
function triggerHaptic() {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate([20, 30, 20])
  }
}

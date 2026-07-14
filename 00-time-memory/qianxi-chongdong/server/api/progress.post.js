import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { userId, level, unlockedItem, reset, autoSaveData, deviceId } = body

  if (!userId) {
    return { success: false, error: '缺少用户标识' }
  }

  const db = await useDatabase()
  if (!db) return { success: false, error: '数据库未连接' }

  // 重置进度：清空解锁项和关卡
  if (reset) {
    await db.query(
      `INSERT INTO user_progress (user_id, current_level, unlocked_items, updated_at)
       VALUES (?, 1, JSON_ARRAY(), NOW())
       ON DUPLICATE KEY UPDATE
         current_level = 1,
         unlocked_items = JSON_ARRAY(),
         updated_at = NOW()`,
      [userId]
    )
    return {
      success: true,
      data: { currentLevel: 1, unlockedItems: [], reset: true }
    }
  }

  // 读取当前进度
  const [rows] = await db.query(
    'SELECT unlocked_items FROM user_progress WHERE user_id = ?',
    [userId]
  )

  let unlockedItems = []
  let currentLevel = level || 1

  if (rows.length > 0) {
    unlockedItems = JSON.parse(rows[0].unlocked_items || '[]')
  }

  // 合并解锁项
  if (unlockedItem && unlockedItem >= 0 && !unlockedItems.includes(unlockedItem)) {
    unlockedItems.push(unlockedItem)
  }

  // 更新最大关卡
  if (level && level > currentLevel) {
    currentLevel = level
  }

  // UPSERT
  await db.query(
    `INSERT INTO user_progress (user_id, current_level, unlocked_items, updated_at)
     VALUES (?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       current_level = GREATEST(current_level, VALUES(current_level)),
       unlocked_items = VALUES(unlocked_items),
       updated_at = NOW()`,
    [userId, currentLevel, JSON.stringify(unlockedItems)]
  )

  return {
    success: true,
    data: { currentLevel, unlockedItems }
  }
})

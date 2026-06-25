import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const userId = query.userId || 'default_user'

  const db = await useDatabase()
  if (!db) return { success: true, data: { currentLevel: 1, unlockedItems: [] } }
  const [rows] = await db.query(
    'SELECT current_level, unlocked_items FROM user_progress WHERE user_id = ?',
    [userId]
  )

  if (rows.length === 0 || !rows[0]) {
    return { success: true, data: { currentLevel: 1, unlockedItems: [] } }
  }

  return {
    success: true,
    data: {
      currentLevel: rows[0].current_level,
      unlockedItems: JSON.parse(rows[0].unlocked_items || '[]')
    }
  }
})
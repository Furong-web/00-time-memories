import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const db = await useDatabase()
  if (!db) return { success: true, data: [] }

  const [rows] = await db.query(
    'SELECT id, user_name, target_year, content, created_at FROM future_letters ORDER BY created_at DESC LIMIT 100'
  )
  return { success: true, data: rows }
})

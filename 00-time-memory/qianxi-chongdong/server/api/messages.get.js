import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const db = await useDatabase()
  if (!db) return { success: true, data: [] }
  const [rows] = await db.query(
    'SELECT id, user_name, message, created_at FROM time_messages ORDER BY created_at DESC LIMIT 50'
  )
  return { success: true, data: rows }
})
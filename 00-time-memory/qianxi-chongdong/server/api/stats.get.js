import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const db = await useDatabase()
  if (!db) return { success: true, data: { total_users: 0, total_messages: 0, total_letters: 0 } }
  const [rows] = await db.query('SELECT * FROM stats WHERE id = 1')

  if (rows.length === 0) {
    return { success: true, data: { total_users: 0, total_messages: 0, total_letters: 0 } }
  }

  return { success: true, data: rows[0] }
})
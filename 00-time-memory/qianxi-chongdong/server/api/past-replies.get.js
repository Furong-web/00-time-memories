import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const db = await useDatabase()
  if (!db) return { success: true, data: [] }

  if (query.userName) {
    const [rows] = await db.query(
      'SELECT id, user_name, content, created_at FROM past_replies WHERE user_name = ? ORDER BY created_at DESC LIMIT 50',
      [query.userName]
    )
    return { success: true, data: rows }
  }

  const [rows] = await db.query(
    'SELECT id, user_name, content, created_at FROM past_replies ORDER BY created_at DESC LIMIT 50'
  )
  return { success: true, data: rows }
})

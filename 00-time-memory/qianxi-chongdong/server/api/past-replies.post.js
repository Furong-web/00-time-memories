import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { userName, content } = body

  if (!content || content.trim().length < 5) {
    return { success: false, error: '内容至少写5个字吧' }
  }

  const db = await useDatabase()
  if (!db) return { success: false, error: '数据库未连接' }

  const [result] = await db.query(
    'INSERT INTO past_replies (user_name, content, created_at) VALUES (?, ?, NOW())',
    [userName || '匿名同学', content.trim()]
  )

  return { success: true, data: { id: result.insertId } }
})

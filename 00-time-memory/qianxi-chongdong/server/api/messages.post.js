import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { userName, message } = body

  if (!message || message.trim().length === 0) {
    return { success: false, error: '留言不能为空' }
  }
  if (message.length > 200) {
    return { success: false, error: '留言不能超过200字' }
  }

  const db = await useDatabase()
  if (!db) return { success: false, error: '数据库未连接' }
  const [result] = await db.query(
    'INSERT INTO time_messages (user_name, message, created_at) VALUES (?, ?, NOW())',
    [userName || '匿名同学', message.trim()]
  )

  return {
    success: true,
    data: {
      id: result.insertId,
      user_name: userName || '匿名同学',
      message: message.trim()
    }
  }
})

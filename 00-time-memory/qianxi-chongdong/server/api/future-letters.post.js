import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { userName, targetYear, content } = body

  if (!content || content.trim().length < 5) {
    return { success: false, error: '内容至少写5个字吧' }
  }
  if (![10, 20].includes(targetYear)) {
    return { success: false, error: '请选择10年或20年' }
  }

  const db = await useDatabase()
  if (!db) return { success: false, error: '数据库未连接' }
  const [result] = await db.query(
    'INSERT INTO future_letters (user_name, target_year, content, created_at) VALUES (?, ?, ?, NOW())',
    [userName || '匿名同学', targetYear, content.trim()]
  )

  // 更新统计
  await db.query(
    `UPDATE stats SET total_letters = (SELECT COUNT(*) FROM future_letters) WHERE id = 1`
  )

  return { success: true, data: { id: result.insertId } }
})
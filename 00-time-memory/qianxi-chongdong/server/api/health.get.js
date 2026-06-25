/**
 * 数据库健康检查 API
 * 返回当前数据库连接状态 + 统计概览
 */
import useDatabase from '~/server/utils/db'

export default defineEventHandler(async (event) => {
  const db = await useDatabase()

  try {
    const [rows] = await db.query('SELECT 1 as alive')
    // 内存模式下 rows[0] 是空数组，MySQL 模式下有 {alive: 1}
    const isMysql = rows?.[0]?.alive === 1

    // 获取统计
    let stats = { total_users: 0, total_messages: 0, total_letters: 0 }
    try {
      const [statRows] = await db.query('SELECT * FROM stats WHERE id = 1')
      if (statRows?.[0]) stats = statRows[0]
    } catch (_) { /* 忽略 */ }

    return {
      success: true,
      data: {
        dbMode: isMysql ? 'mysql' : 'memory',
        connected: true,
        stats
      }
    }
  } catch (e) {
    return {
      success: true,
      data: {
        dbMode: 'none',
        connected: false,
        message: '后端服务异常'
      }
    }
  }
})

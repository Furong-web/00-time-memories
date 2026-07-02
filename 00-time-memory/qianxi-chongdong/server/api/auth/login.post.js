import useDatabase from '~/server/utils/db'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'qianxi-dev-secret'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { username, password } = body

  if (!username || !password) {
    return { success: false, error: '用户名和密码不能为空' }
  }

  const db = await useDatabase()

  // ===== 查找用户 =====
  const [rows] = await db.query(
    'SELECT * FROM users WHERE username = ?',
    [username]
  )
  if (!rows || rows.length === 0) {
    return { success: false, error: '用户名或密码错误' }
  }

  const user = rows[0]

  // ===== bcrypt 比对密码 =====
  const match = bcrypt.compareSync(password, user.password)
  if (!match) {
    return { success: false, error: '用户名或密码错误' }
  }

  const displayName = user.nickname || user.username
  const isAdmin = !!(user.is_admin === 1 || user.is_admin === true)

  // ===== 签发 JWT =====
  const token = jwt.sign(
    { username: user.username, nickname: displayName, isAdmin },
    JWT_SECRET,
    { expiresIn: '7d' }
  )

  return {
    success: true,
    data: { token, user: { username: user.username, nickname: displayName, isAdmin } },
  }
})

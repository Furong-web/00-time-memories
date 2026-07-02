import useDatabase from '~/server/utils/db'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'qianxi-dev-secret'
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin'
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { username, password } = body

  if (!username || !password) {
    return { success: false, error: '用户名和密码不能为空' }
  }

  // ===== 管理员直接登录（无需数据库注册） =====
  if (username === ADMIN_USERNAME) {
    const adminPasswordHash = ADMIN_PASSWORD_HASH
      ? ADMIN_PASSWORD_HASH
      : bcrypt.hashSync('1234', bcrypt.genSaltSync(10))

    const match = bcrypt.compareSync(password, adminPasswordHash)
    if (!match) {
      return { success: false, error: '管理员密码错误' }
    }

    const token = jwt.sign(
      { username: ADMIN_USERNAME, nickname: '管理员', gender: null, isAdmin: true },
      JWT_SECRET,
      { expiresIn: '7d' }
    )

    return {
      success: true,
      data: { token, user: { username: ADMIN_USERNAME, nickname: '管理员', gender: null, isAdmin: true } },
    }
  }

  // ===== 普通用户：查数据库 =====
  const db = await useDatabase()

  const [rows] = await db.query(
    'SELECT * FROM users WHERE username = ?',
    [username]
  )
  console.log('[login] 查询用户:', username, '结果行数:', rows?.length || 0)

  if (!rows || rows.length === 0) {
    console.log('[login] 用户不存在:', username)
    return { success: false, error: '用户名或密码错误' }
  }

  const user = rows[0]
  console.log('[login] 用户存在, 密码哈希前缀:', (user.password || '').substring(0, 20))

  // ===== bcrypt 比对密码 =====
  const match = bcrypt.compareSync(password, user.password)
  console.log('[login] 密码比对结果:', match)

  if (!match) {
    return { success: false, error: '用户名或密码错误' }
  }

  const displayName = user.nickname || user.username
  const isAdmin = !!(user.is_admin === 1 || user.is_admin === true)
  const userGender = user.gender || null

  // ===== 签发 JWT =====
  const token = jwt.sign(
    { username: user.username, nickname: displayName, gender: userGender, isAdmin },
    JWT_SECRET,
    { expiresIn: '7d' }
  )

  return {
    success: true,
    data: { token, user: { username: user.username, nickname: displayName, gender: userGender, isAdmin } },
  }
})

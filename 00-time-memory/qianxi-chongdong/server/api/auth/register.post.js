import useDatabase from '~/server/utils/db'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'qianxi-dev-secret'
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || ''

export default defineEventHandler(async (event) => {
  let body
  try {
    body = await readBody(event)
  } catch (e) {
    console.error('[register] 解析请求体失败:', e.message)
    return { success: false, error: '请求参数异常，请重试' }
  }

  const { username, password, nickname, gender } = body
  console.log('[register] 收到注册请求:', { username, hasPassword: !!password })

  // ===== 校验 =====
  if (!username || !password) {
    return { success: false, error: '用户名和密码不能为空' }
  }
  if (username.length < 2 || username.length > 20) {
    return { success: false, error: '用户名长度应为 2~20 个字符' }
  }
  if (password.length < 4) {
    return { success: false, error: '密码长度至少 4 位' }
  }

  let db
  try {
    db = await useDatabase()
  } catch (e) {
    console.error('[register] 数据库连接失败:', e.message)
    return { success: false, error: '数据库连接失败，请稍后重试' }
  }

  // ===== 检查用户名唯一性 =====
  try {
    const [existing] = await db.query(
      'SELECT id FROM users WHERE username = ?',
      [username]
    )
    if (existing && existing.length > 0) {
      return { success: false, error: '该用户名已被注册，换一个吧' }
    }
  } catch (e) {
    console.error('[register] 查询用户失败:', e.message)
    return { success: false, error: '查询数据库失败，请重试' }
  }

  // ===== bcrypt 哈希密码 =====
  const salt = bcrypt.genSaltSync(10)
  const hashedPassword = bcrypt.hashSync(password, salt)

  // ===== 判断是否为管理员（通过 .env 配置） =====
  const isAdmin = username === ADMIN_USERNAME

  // ===== 校验性别 =====
  const validGender = gender === 'male' || gender === 'female' ? gender : null

  // ===== 创建用户 =====
  const displayName = nickname || username
  await db.query(
    'INSERT INTO users (username, password, nickname, gender, is_admin) VALUES (?, ?, ?, ?, ?)',
    [username, hashedPassword, displayName, validGender, isAdmin ? 1 : 0]
  )

  // ===== 签发 JWT =====
  const token = jwt.sign(
    { username, nickname: displayName, gender: validGender, isAdmin },
    JWT_SECRET,
    { expiresIn: '7d' }
  )

  return {
    success: true,
    data: { token, user: { username, nickname: displayName, gender: validGender, isAdmin } },
  }
})

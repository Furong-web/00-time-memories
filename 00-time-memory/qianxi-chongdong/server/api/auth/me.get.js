import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'qianxi-dev-secret'

export default defineEventHandler(async (event) => {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { success: false, error: '未登录' }
  }

  const token = authHeader.slice(7)

  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    return {
      success: true,
      data: {
        user: {
          username: decoded.username,
          nickname: decoded.nickname || decoded.username,
          gender: decoded.gender || null,
          isAdmin: !!decoded.isAdmin,
        },
      },
    }
  } catch (e) {
    return { success: false, error: '登录已过期，请重新登录' }
  }
})

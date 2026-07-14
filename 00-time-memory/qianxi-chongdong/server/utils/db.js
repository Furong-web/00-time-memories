/**
 * 数据库工具 - 优先 TiDB Cloud / MySQL，不可用时降级为内存存储
 *
 * 连接方式优先级:
 *   1. DATABASE_URL（TiDB Cloud / PlanetScale 连接字符串，推荐）
 *   2. DB_HOST + DB_USER + DB_PASSWORD + DB_NAME（独立配置）
 *   3. 内存存储（开发环境降级）
 */

let dbMode = 'auto' // 'mysql' | 'memory'
let pool = null

// ===== 内存存储 =====
const memoryStore = {
  time_messages: [],
  future_letters: [],
  user_progress: {},
  users: [],
  past_replies: [],
  stats: { total_users: 0, total_messages: 0, total_letters: 0 },
}

function memoryDB() {
  return {
    query: async (sql, params = []) => {
      const sqlUpper = sql.trim().toUpperCase()

      // INSERT INTO time_messages
      if (sqlUpper.includes('INSERT INTO TIME_MESSAGES')) {
        const row = {
          id: memoryStore.time_messages.length + 1,
          user_name: params[0] || '匿名同学',
          message: params[1] || '',
          created_at: new Date().toISOString(),
        }
        memoryStore.time_messages.unshift(row)
        memoryStore.stats.total_messages = memoryStore.time_messages.length
        return [[{ ...row, insertId: row.id }]]
      }

      // SELECT FROM time_messages
      if (sqlUpper.includes('SELECT') && sqlUpper.includes('FROM TIME_MESSAGES')) {
        const limit = sqlUpper.includes('LIMIT 50') ? 50 : 9999
        return [memoryStore.time_messages.slice(0, limit)]
      }

      // INSERT INTO future_letters
      if (sqlUpper.includes('INSERT INTO FUTURE_LETTERS')) {
        const row = {
          id: memoryStore.future_letters.length + 1,
          user_name: params[0] || '匿名同学',
          target_year: params[1] || 10,
          content: params[2] || '',
          created_at: new Date().toISOString(),
        }
        memoryStore.future_letters.unshift(row)
        memoryStore.stats.total_letters = memoryStore.future_letters.length
        return [[{ ...row, insertId: row.id }]]
      }

      // SELECT FROM future_letters
      if (sqlUpper.includes('SELECT') && sqlUpper.includes('FROM FUTURE_LETTERS')) {
        return [memoryStore.future_letters]
      }

      // INSERT INTO past_replies
      if (sqlUpper.includes('INSERT INTO PAST_REPLIES')) {
        const row = {
          id: memoryStore.past_replies.length + 1,
          user_name: params[0] || '匿名同学',
          content: params[1] || '',
          created_at: new Date().toISOString(),
        }
        memoryStore.past_replies.unshift(row)
        return [[{ ...row, insertId: row.id }]]
      }

      // SELECT FROM past_replies
      if (sqlUpper.includes('SELECT') && sqlUpper.includes('FROM PAST_REPLIES')) {
        if (sqlUpper.includes('WHERE USER_NAME')) {
          const userName = params && params[0]
          const filtered = memoryStore.past_replies.filter(r => r.user_name === userName)
          return [filtered]
        }
        return [memoryStore.past_replies]
      }

      // INSERT/UPDATE user_progress
      if (sqlUpper.includes('INSERT INTO USER_PROGRESS')) {
        const userId = params[0]
        const currentLevel = params[1]
        const unlockedItems = JSON.parse(params[2] || '[]')
        memoryStore.user_progress[userId] = { user_id: userId, current_level: currentLevel, unlocked_items: JSON.stringify(unlockedItems) }
        return [[{ affectedRows: 1 }]]
      }

      // SELECT FROM user_progress
      if (sqlUpper.includes('SELECT') && sqlUpper.includes('FROM USER_PROGRESS')) {
        const userId = params[0]
        const row = memoryStore.user_progress[userId]
        return row ? [[row]] : [[]]
      }

      // SELECT FROM stats
      if (sqlUpper.includes('SELECT') && sqlUpper.includes('FROM STATS')) {
        return [[memoryStore.stats]]
      }

      // UPDATE stats
      if (sqlUpper.includes('UPDATE STATS')) {
        return [[{ affectedRows: 1 }]]
      }

      // INSERT INTO users
      if (sqlUpper.includes('INSERT INTO USERS')) {
        const ADMIN_USERNAME = process.env.ADMIN_USERNAME || ''
        const row = {
          id: memoryStore.users.length + 1,
          username: params[0],
          password: params[1],
          nickname: params[2] || null,
          gender: params[3] || null,
          is_admin: params[0] === ADMIN_USERNAME ? 1 : 0,
          created_at: new Date().toISOString(),
        }
        memoryStore.users.push(row)
        memoryStore.stats.total_users = memoryStore.users.length
        return [[{ ...row, insertId: row.id }]]
      }

      // SELECT FROM users (by username or all)
      if (sqlUpper.includes('SELECT') && sqlUpper.includes('FROM USERS')) {
        const username = params && params[0]
        if (sqlUpper.includes('WHERE')) {
          const user = memoryStore.users.find(u => u.username === username)
          return [user ? [user] : []]
        }
        return [memoryStore.users]
      }

      return [[]]
    },
  }
}

// ===== 自动建表 SQL =====
// 注意：TiDB Cloud / PlanetScale 不支持 JSON 列类型，所以 user_progress.unlocked_items 使用 TEXT
const MIGRATION_SQL = `
  CREATE TABLE IF NOT EXISTS time_messages (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_name   VARCHAR(50)  NOT NULL DEFAULT '匿名同学',
    message     TEXT         NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_created_at (created_at DESC)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

  CREATE TABLE IF NOT EXISTS future_letters (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_name   VARCHAR(50)  NOT NULL DEFAULT '匿名同学',
    target_year INT          NOT NULL,
    content     TEXT         NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_created_at (created_at DESC)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

  CREATE TABLE IF NOT EXISTS past_replies (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_name   VARCHAR(50)  NOT NULL DEFAULT '匿名同学',
    content     TEXT         NOT NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_name (user_name),
    INDEX idx_created_at (created_at DESC)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

  CREATE TABLE IF NOT EXISTS user_progress (
    user_id        VARCHAR(100) NOT NULL PRIMARY KEY,
    current_level  INT          NOT NULL DEFAULT 1,
    unlocked_items TEXT         NULL DEFAULT NULL COMMENT 'JSON 数组字符串，如 ["classroom","mp3"]',
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_updated_at (updated_at DESC)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

  CREATE TABLE IF NOT EXISTS stats (
    id              INT PRIMARY KEY DEFAULT 1,
    total_users     INT NOT NULL DEFAULT 0,
    total_messages  INT NOT NULL DEFAULT 0,
    total_letters   INT NOT NULL DEFAULT 0,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

  CREATE TABLE IF NOT EXISTS users (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL,
    nickname    VARCHAR(50)  DEFAULT NULL,
    gender      VARCHAR(10)  DEFAULT NULL COMMENT 'male / female',
    is_admin    TINYINT(1)   DEFAULT 0,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_username (username)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

  INSERT IGNORE INTO stats (id, total_users, total_messages, total_letters) VALUES (1, 0, 0, 0);
`

// 兼容旧表：给已存在的 users 表添加缺失的 gender 列
const MIGRATION_ALTER_SQLS = [
  "ALTER TABLE users ADD COLUMN gender VARCHAR(10) DEFAULT NULL",
]

const DB_CONNECT_TIMEOUT_MS = 5000

// ===== 带超时的 Promise 包装器 =====
function withTimeout(promise, ms, errMsg) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(errMsg + '(' + ms + 'ms 超时)')), ms)
    )
  ])
}

// ===== 初始化 MySQL/TiDB Cloud 连接 =====
async function initMySQL() {
  if (pool) return pool

  try {
    // ===== 快速检查：没有数据库配置时直接跳到内存模式 =====
    const hasDbConfig = process.env.DATABASE_URL ||
                        (process.env.DB_HOST && process.env.DB_HOST !== 'localhost')

    if (!hasDbConfig) {
      dbMode = 'memory'
      console.log('ℹ️ 未检测到数据库配置，使用内存存储模式')
      return null
    }

    const mysql = await import('mysql2/promise')
    const mod = mysql.default || mysql

    const databaseUrl = process.env.DATABASE_URL
    if (databaseUrl) {
      // ===== 方式 1：DATABASE_URL（TiDB Cloud / PlanetScale）=====
      let parsed
      try {
        parsed = new URL(databaseUrl)
      } catch (urlErr) {
        throw new Error('DATABASE_URL 格式解析失败: ' + urlErr.message)
      }
      pool = mod.createPool({
        host: parsed.hostname,
        port: parseInt(parsed.port) || 4000,
        user: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
        database: parsed.pathname.replace(/^\//, '') || 'qianxi_chongdong',
        waitForConnections: false,   // 不等待可用连接，避免阻塞
        connectionLimit: 1,         // Vercel Serverless 只需要 1 个连接
        acquireTimeout: 3000,       // 获取连接超时 3 秒
        connectTimeout: DB_CONNECT_TIMEOUT_MS,
        idleTimeout: 10000,         // 空闲连接 10 秒后回收
        enableKeepAlive: true,      // TCP keep-alive
        keepAliveInitialDelay: 5000,
        ssl: { rejectUnauthorized: false },
      })
    } else {
      // ===== 方式 2：独立配置（仅当 DB_HOST 不是 localhost 时）=====
      const dbHost = process.env.DB_HOST || ''
      if (!dbHost || dbHost === 'localhost' || dbHost === '127.0.0.1') {
        dbMode = 'memory'
        console.log('ℹ️ DB_HOST 为 localhost，跳过 MySQL 连接，使用内存模式')
        return null
      }
      pool = mod.createPool({
        host: dbHost,
        port: parseInt(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'qianxi_chongdong',
        waitForConnections: false,
        connectionLimit: 1,
        acquireTimeout: 3000,
        connectTimeout: DB_CONNECT_TIMEOUT_MS,
        idleTimeout: 10000,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
      })
    }

    // 测试连接（带超时保护）
    await withTimeout(
      pool.query('SELECT 1'),
      DB_CONNECT_TIMEOUT_MS,
      '数据库连接测试超时'
    )
    dbMode = 'mysql'
    console.log('✅ 数据库已连接（TiDB Cloud / MySQL）')

    // 自动建表
    try {
      const statements = MIGRATION_SQL
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0)
      for (const stmt of statements) {
        await pool.query(stmt)
      }
      console.log('✅ 数据库表已就绪')
    } catch (migErr) {
      console.warn('⚠️ 自动建表跳过:', migErr.message)
    }

    // 兼容旧表
    for (const alterSql of MIGRATION_ALTER_SQLS) {
      try {
        await pool.query(alterSql)
      } catch (_) { /* 忽略 */ }
    }

    return pool
  } catch (e) {
    dbMode = 'memory'
    console.log('⚠️ 数据库不可用，降级为内存存储:', e.message?.slice(0, 80))
    pool = null
    return null
  }
}

export default async function useDatabase() {
  if (dbMode === 'memory') return memoryDB()
  if (dbMode === 'mysql' && pool) return pool

  const mysqlPool = await initMySQL()
  if (mysqlPool) return mysqlPool

  return memoryDB()
}

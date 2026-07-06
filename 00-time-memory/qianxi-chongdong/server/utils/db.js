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

// ===== 初始化 MySQL/PlanetScale 连接 =====
async function initMySQL() {
  if (pool) return pool
  try {
    const mysql = await import('mysql2/promise')
    const mod = mysql.default || mysql

    const databaseUrl = process.env.DATABASE_URL
    if (databaseUrl) {
      // ===== 方式 1：使用 DATABASE_URL（PlanetScale 连接字符串） =====
      try {
        const parsed = new URL(databaseUrl)
        pool = mod.createPool({
          host: parsed.hostname,
          port: parseInt(parsed.port) || 3306,
          user: decodeURIComponent(parsed.username),
          password: decodeURIComponent(parsed.password),
          database: parsed.pathname.replace(/^\//, ''),
          waitForConnections: true,
          connectionLimit: 2,
          connectTimeout: 10000,
          ssl: { rejectUnauthorized: true },
        })
      } catch (urlErr) {
        throw new Error('DATABASE_URL 格式解析失败: ' + urlErr.message)
      }
    } else {
      // ===== 方式 2：使用独立配置 =====
      pool = mod.createPool({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'qianxi_chongdong',
        waitForConnections: true,
        connectionLimit: 2,
        connectTimeout: 10000,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
      })
    }

    // 测试连接
    await pool.query('SELECT 1')
    dbMode = 'mysql'
    console.log('✅ 数据库已连接（PlanetScale/MySQL）')

    // 自动建表（兜底：即使没手动执行 SQL 也能跑）
    try {
      const statements = MIGRATION_SQL
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0)
      for (const stmt of statements) {
        await pool.query(stmt)
      }
      console.log('✅ 数据库表已就绪（自动迁移完成）')
    } catch (migErr) {
      console.warn('⚠️ 自动建表失败（表可能已存在）:', migErr.message)
    }

    // 兼容旧表：尝试添加缺失列（忽略"列已存在"错误）
    for (const alterSql of MIGRATION_ALTER_SQLS) {
      try {
        await pool.query(alterSql)
        console.log('✅ 兼容迁移:', alterSql)
      } catch (alterErr) {
        if (!alterErr.message?.includes('Duplicate column')) {
          console.warn('⚠️ 兼容迁移跳过:', alterErr.message)
        }
      }
    }

    return pool
  } catch (e) {
    dbMode = 'memory'
    console.log('⚠️ 数据库不可用，使用内存存储（数据重启后丢失）')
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

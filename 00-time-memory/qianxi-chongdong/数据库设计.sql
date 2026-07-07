-- ============================================================
-- 千禧虫洞 (qianxi_chongdong) 数据库设计
-- 00后青春回忆互动网站
-- ============================================================

CREATE DATABASE IF NOT EXISTS qianxi_chongdong
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE qianxi_chongdong;

-- ============================================================
-- 1. 用户表（登录注册）
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(50)  NOT NULL UNIQUE COMMENT '用户名（用于登录）',
  password    VARCHAR(255) NOT NULL COMMENT 'bcrypt 哈希密码',
  nickname    VARCHAR(50)  DEFAULT NULL COMMENT '显示昵称（同学名）',
  gender      VARCHAR(10)  DEFAULT NULL COMMENT '性别：male / female',
  is_admin    TINYINT(1)   DEFAULT 0 COMMENT '是否为管理员（1=是，0=否）',
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='用户账号 - 登录注册';

-- ============================================================
-- 2. 时光留言表（弹幕数据）
-- ============================================================
CREATE TABLE IF NOT EXISTS time_messages (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_name   VARCHAR(50)  NOT NULL DEFAULT '匿名同学' COMMENT '发消息的人',
  message     TEXT         NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_created_at (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='留言弹幕 - QQ空间场景收集的所有留言';

-- ============================================================
-- 3. 未来信件表
-- ============================================================
CREATE TABLE IF NOT EXISTS future_letters (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_name   VARCHAR(50)  NOT NULL DEFAULT '匿名同学',
  target_year INT          NOT NULL COMMENT '目标年数：10 或 20',
  content     TEXT         NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_created_at (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='未来信 - 给十年后的自己';

-- ============================================================
-- 4. 用户进度表
-- 注意：PlanetScale（Vitess）不支持 JSON 列类型，所以使用 TEXT
-- 实际存储为 JSON.stringify 后的字符串，读取时 JSON.parse
-- ============================================================
CREATE TABLE IF NOT EXISTS user_progress (
  user_id        VARCHAR(100) NOT NULL PRIMARY KEY COMMENT '关联 users.username',
  current_level  INT          NOT NULL DEFAULT 1,
  unlocked_items TEXT         NULL     DEFAULT NULL COMMENT 'JSON 数组字符串，如 ["classroom","mp3"]',
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_updated_at (updated_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='用户进度 - 场景解锁记录';

-- ============================================================
-- 5. 全局统计表
-- ============================================================
CREATE TABLE IF NOT EXISTS stats (
  id              INT PRIMARY KEY DEFAULT 1,
  total_users     INT NOT NULL DEFAULT 0,
  total_messages  INT NOT NULL DEFAULT 0,
  total_letters   INT NOT NULL DEFAULT 0,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='全站统计';

-- 初始化统计记录
INSERT IGNORE INTO stats (id, total_users, total_messages, total_letters) VALUES (1, 0, 0, 0);

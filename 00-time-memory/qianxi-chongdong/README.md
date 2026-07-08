# 千禧虫洞（qianxi-chongdong）

> 一段属于 00 后的青春回忆解谜游戏 —— 用网页技术复刻千禧年代的校园记忆，
> 并封装为可"添加到桌面"的移动端应用（PWA）。

---

## 一、项目概述

**千禧虫洞**是一款面向 00 后群体的怀旧主题互动网站。项目以"千禧年代（2000 年前后）"的校园生活为蓝本，
通过多个沉浸式的互动场景（磁带听力、MP3、小游戏、留言墙、未来信等）串联起一段青春回忆解谜体验。

- 定位：青春回忆 / 解谜互动 / 轻社交
- 形态：Nuxt 4 全栈 Web 应用，支持 PWA 安装到手机桌面
- 设计基调：复古怀旧、暗色质感、千禧风视觉语言
- 目标人群：希望重温童年/少年记忆的 00 后用户，及用于课程展示/答辩的互动 Demo

---

## 二、核心功能与亮点

### 1. 智能沉浸省电模式（Idle Dimming）★ 项目亮点

针对移动端长时间浏览场景，项目内置基于活动监听的**空闲沉浸省电机制**：

- 实时监测 `touch / click / scroll` 等交互信号；
- 判定用户超过 **60 秒**无操作，整屏在 1 秒内柔和渐暗至 **60% 亮度**，
  既降低设备功耗、延长续航，又营造出"回忆沉淀"的静默氛围；
- 一旦用户触碰、滑动或点击，画面**即刻无感恢复全亮**，交互回来即唤醒。

技术上通过 `composables/useMobileSettings.js` 的 `startIdleMonitor()` 做空闲判定，
再切换 `<body>` 类并配合 `app.vue` 中 `@keyframes idleDim { to { filter: brightness(0.6) } }`
的 CSS 动画实现，**零额外依赖、性能开销极低**。设计兼顾"续航优化"与"情感化沉浸"——
暗淡不是卡顿，而是刻意为之的"留白"。

### 2. 移动端 App 化（PWA）★ 项目亮点

项目已接入 `@vite-pwa/nuxt` 模块，将 Web 应用封装为**渐进式 Web 应用（PWA）**：

- **可安装**：浏览器自动提示"添加到主屏幕"，手机桌面生成独立图标；
- **可离线**：Service Worker 缓存页面与静态资源，断网/弱网也能秒开；
- **音频缓存**：`mp3/wav/ogg` 资源走 `CacheFirst` 策略，缓存 30 天，反复播放不重复耗流；
- **自动更新**：`registerType: 'autoUpdate'`，后台静默更新到新版本；
- **全屏沉浸**：`display: standalone` + iOS `apple-mobile-web-app-capable`，打开后无浏览器地址栏，
  体验接近原生 App；`app.vue` 中还自带自定义安装引导横幅（`beforeinstallprompt` 监听）。

> 注：PWA 的"安装 + 离线"能力需在 **HTTPS** 环境下生效（本地 `http://localhost` 仅开发调试用）。
> 详见第八节《部署与移动端体验》。

### 3. 三年（1）班听力测试 ★ 本人主要负责

面向"听力测试"主题的互动场景（组件 `SceneClassroom.vue`），完整交互流程如下：

1. **3D 磁带解锁**：通过 Three.js 渲染的可旋转磁带模型，将磁带轮转动至 **180°** 解锁回忆；
2. **放入磁带**：解锁后点击"放入"，进入听力播放状态；
3. **听音播放**：调用音频播放器，支持进度条、±5 秒快进/快退、播放/暂停；
4. **波形可视化**：基于 Web Audio `AnalyserNode` 实时绘制声波与频谱均衡器，增强听感反馈；
5. **成绩单 + 小红花榜**：音频自然播放完成（进度 ≥ 95%）即判定"听力完成"，生成**成绩单**并累加
   **小红花榜**（完成次数），成绩与榜单保存于浏览器 `localStorage`，刷新不丢失。

### 4. 其他互动场景

| 场景 | 组件 | 说明 |
|------|------|------|
| 磁带听力 | `SceneClassroom.vue` | 三年（1）班听力测试（见上） |
| MP3 播放 | `SceneMP3.vue` | 千禧风 MP3 播放器 |
| PC 小游戏 | `ScenePCGame.vue` | 复古电脑小游戏（火男孩 `GameFireboy.vue`） |
| 篮球场景 | `SceneBasketball.vue` | 怀旧体育活动场景 |
| 留言弹幕墙 | `DanmakuWall.vue` / `wall.vue` | QQ 空间风格的滚动留言 |
| 未来信 | `Letter10years.vue` | 给 10 年/20 年后的自己写信 |
| 磁带 3D 模型 | `ThreeCassette.vue` | 复用的 Three.js 磁带组件 |

### 5. 账号与轻社交

- **登录注册**（`/login`、`/register`）：基于 `bcryptjs` 密码哈希 + `jsonwebtoken` 令牌鉴权；
- **时光留言**：用户留言以弹幕形式展示，数据经 `/api/messages` 持久化；
- **未来信**：写给未来的信经 `/api/future-letters` 持久化；
- **全局统计**：`/api/stats` 汇总全站用户数、留言数、信件数。

---

## 三、技术栈

| 分层 | 技术 | 说明 |
|------|------|------|
| 前端框架 | **Nuxt 4**（Vue 3 + Vite） | SSR/SSG 全栈框架，`srcDir` 保持源码在根目录 |
| UI / 视图 | Vue 3 `<script setup>` | 组合式 API，单文件组件 |
| 3D 渲染 | **Three.js** `^0.184` | 磁带 3D 模型、旋转/弹出交互 |
| 音频 | Web Audio API + `useAudioPlayer` | 播放控制、`AnalyserNode` 频谱可视化 |
| 状态/存储 | Vue `ref` + `localStorage` | 设置、进度、成绩单、Hint 等本地持久化 |
| PWA | **@vite-pwa/nuxt** `^1.1.1` | Service Worker、manifest、离线缓存 |
| 后端 | **Nitro**（Nuxt 内置 Serverless） | `server/api` 提供 11 个 API 接口 |
| 鉴权 | `bcryptjs` + `jsonwebtoken` | 密码哈希、JWT 令牌 |
| 数据库 | **TiDB Cloud / MySQL**（兼容） | 通过 `mysql2` 连接；无配置时自动降级为内存存储 |
| 部署 | **Vercel**（前端 + Serverless API） | 自动 HTTPS、全球 CDN、Git 自动部署 |

---

## 四、系统设计

### 4.1 总体架构

```
┌─────────────────────────────────────────────┐
│   手机 / 浏览器（扫码或点击桌面图标）          │
│   打开 PWA → 全屏独立窗口（无地址栏）         │
└───────────────────┬─────────────────────────┘
                    │ HTTPS（PWA 安装/离线必需）
┌───────────────────▼─────────────────────────┐
│            Vercel（全球 CDN + Serverless）     │
│  ┌──────────────────────────────────────┐    │
│  │ 静态资源 HTML/CSS/JS/MP3/SVG          │    │
│  │  → Service Worker 缓存（离线可开）    │    │
│  └──────────────────────────────────────┘    │
│  ┌──────────────────────────────────────┐    │
│  │ Nitro Serverless API（11 个接口）     │    │
│  │  auth / messages / future-letters /   │    │
│  │  progress / stats / health            │    │
│  └───────────────┬──────────────────────┘    │
└──────────────────┼──────────────────────────┘
                   │ mysql2（SSL 加密）
┌──────────────────▼──────────────────────────┐
│  TiDB Cloud（云端 MySQL 兼容，国产可直连）    │
│  users / time_messages / future_letters /     │
│  user_progress / stats                        │
│  （未配置数据库时自动降级为内存存储）         │
└───────────────────────────────────────────────┘
```

### 4.2 前端架构

- **页面层 `pages/`**：`index.vue`（主页/场景入口）、`login.vue`、`register.vue`、`wall.vue`（弹幕墙）；
- **组件层 `components/`**：11 个 Vue 组件，按场景拆分（课堂、MP3、小游戏、篮球、信件、弹幕、3D 磁带、设置面板等）；
- **组合式函数 `composables/`**：
  - `useAuth.js` —— 登录态与 JWT 管理；
  - `useMobileSettings.js` —— **省电模式 / 夜间护眼 / 画质档位**等移动端设置（含空闲检测 `startIdleMonitor`）；
  - `useAudioPlayer.js` —— 音频播放与频谱分析；
  - `useAutoSave.js` —— 进度自动保存（本地 + `/api/progress`）；
  - `useHintSystem.js` —— 提示 token 与已用提示本地持久化；
  - `useTouchControls.js` —— 移动端触控手势；
- **全局壳 `app.vue`**：登录守卫、加载动画、省电模式初始化、PWA 安装横幅。

### 4.3 后端架构（Nitro Serverless）

`server/api/` 提供 11 个接口，统一经 `server/utils/db.js` 访问数据库：

| 接口 | 方法 | 功能 |
|------|------|------|
| `/api/auth/register` | POST | 注册（bcrypt 哈希密码） |
| `/api/auth/login` | POST | 登录（签发 JWT） |
| `/api/auth/me` | GET | 当前用户信息 |
| `/api/messages` | GET / POST | 时光留言列表 / 发布 |
| `/api/future-letters` | GET / POST | 未来信列表 / 提交 |
| `/api/progress` | GET / POST | 用户进度读取 / 保存 |
| `/api/stats` | GET | 全站统计 |
| `/api/health` | GET | 健康检查 |

### 4.4 数据访问与降级策略

`server/utils/db.js` 实现**双模式适配**：

1. 优先连接 **TiDB Cloud / MySQL**（通过 `DATABASE_URL` 或 `DB_HOST` 等环境变量）；
2. 未检测到数据库配置或连接失败时，**自动降级为内存存储（in-memory）**，
   保证无数据库也能本地运行与演示（注意：内存模式数据不跨进程持久化，生产建议配置 TiDB）。

---

## 五、数据库设计

数据库 `qianxi_chongdong`（utf8mb4），由 `数据库设计.sql` 定义，核心 5 张表：

### 1. users —— 用户账号
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK 自增 | 用户 ID |
| username | VARCHAR(50) UNIQUE | 登录用户名 |
| password | VARCHAR(255) | bcrypt 哈希密码 |
| nickname | VARCHAR(50) | 显示昵称 |
| gender | VARCHAR(10) | 性别（male/female） |
| is_admin | TINYINT(1) | 是否管理员 |
| created_at | DATETIME | 注册时间 |

### 2. time_messages —— 时光留言（弹幕）
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK 自增 | 留言 ID |
| user_name | VARCHAR(50) | 发信人（默认"匿名同学"） |
| message | TEXT | 留言内容 |
| created_at | DATETIME | 发布时间 |

### 3. future_letters —— 未来信
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK 自增 | 信件 ID |
| user_name | VARCHAR(50) | 发信人 |
| target_year | INT | 目标年数（10 或 20） |
| content | TEXT | 信件内容 |
| created_at | DATETIME | 提交时间 |

### 4. user_progress —— 用户进度
| 字段 | 类型 | 说明 |
|------|------|------|
| user_id | VARCHAR(100) PK | 关联 users.username |
| current_level | INT | 当前关卡 |
| unlocked_items | TEXT | JSON 数组字符串（如 `["classroom","mp3"]`） |
| created_at / updated_at | DATETIME | 创建 / 更新时间 |

> 说明：`unlocked_items` 使用 TEXT 而非 JSON 列，以兼容 TiDB Cloud / PlanetScale（Vitess）不支持 JSON 列的限制，运行时 `JSON.parse/stringify`。

### 5. stats —— 全站统计
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INT PK（默认 1） | 单行统计记录 |
| total_users / total_messages / total_letters | INT | 累计用户/留言/信件数 |
| updated_at | DATETIME | 更新时间 |

---

## 六、核心功能详解：三年（1）班听力测试

> 组件：`components/SceneClassroom.vue`，3D 磁带：`components/ThreeCassette.vue`

**交互流程**

1. **解锁**：转动 3D 磁带轮，角度实时显示；达到 **180°** 触发解锁（磁带舱打开）；
2. **放入磁带**：点击"放入"按钮，磁带推入，进入播放就绪态；
3. **听音**：点击播放，调用 `useAudioPlayer` 播放听力音频；支持播放/暂停、±5 秒快进快退、进度条拖拽；
4. **可视化**：`AnalyserNode` 采集频域数据，Canvas 实时绘制声波与频谱均衡器；
5. **完成判定**：音频自然播放至进度 ≥ 95%，判定"听力完成"，`completedCount + 1`；
6. **成绩单 & 小红花榜**：调用 `saveReportEntry()` 写入成绩单、`updateFlowerBoard()` 更新小红花榜，
   数据持久化到 `localStorage`，刷新不丢；支持"再来一遍""完全重置"。

**技术要点**：Three.js 3D 模型与 Vue 状态双向绑定（`v-model:rotationAngle`）；音频与 3D 动作联动
（弹出磁带 → 暂停音频）；空闲省电与护眼模式在该场景同样生效。

---

## 七、项目分工（本人贡献）

- 负责「三年（1）班听力测试」交互页面的设计与开发，实现 3D 磁带解锁、听音答题、进度反馈与成绩单/小红花榜的完整流程；
- 统筹项目整体视觉风格与 UI 规范，统一色彩、字体与动效语言，确立复古怀旧的设计基调；
- 完成 Web 应用到移动端 App 的封装（PWA 化），实现"添加到主屏幕、独立全屏运行"的 App 化体验；
- 编写项目的运行与构建脚本（`dev` / `build` / `generate` / `preview`），规范本地开发与部署流程；
- 设计并实现「智能沉浸省电模式」，在闲置时柔和暗化屏幕，兼顾续航优化与情感化沉浸体验。

---

## 八、部署与移动端体验（0 成本方案）

项目采用 **Vercel + TiDB Cloud + GitHub** 组合，**全程免费（¥0/月）**：

| 服务 | 费用 | 说明 |
|------|------|------|
| GitHub | 免费 | 托管代码（Private/Public 均可） |
| Vercel | 免费 | 自动 HTTPS、全球 CDN、Serverless API（100GB 带宽/月） |
| TiDB Cloud | 免费 | Serverless Tier：5GB 存储 + 5000 万次查询/月（MySQL 兼容，国内可直连） |
| **总计** | **¥0** | — |

**手机体验路径**

1. 部署到 Vercel 后获得 `https://xxx.vercel.app` 公网 HTTPS 地址；
2. 手机浏览器打开 → 菜单「添加到主屏幕」→ 桌面出现图标，点开即全屏独立 App；
3. 生成二维码保存，扫码即玩，电脑无需开机。

> 详细说明与逐步操作见 **`DEPLOY_GUIDE.md`**。
> 若暂不需要持久化数据，也可不配置 TiDB，项目将以内存模式运行（仍为 ¥0，仅数据不跨进程保存）。

**本地自测（HTTP，不能安装 PWA，但功能可玩）**

```bash
npm install
npm run dev --host      # 同 WiFi 下手机访问 http://<电脑局域网IP>:3000
```

---

## 九、运行脚本

| 命令 | 说明 |
|------|------|
| `npm install` | 安装依赖（含 `@vite-pwa/nuxt`） |
| `npm run dev` | 本地开发（`--host` 支持局域网手机访问） |
| `npm run build` | 生产构建，**自动生成 Service Worker 与 manifest（PWA 生效）** |
| `npm run generate` | 静态站点生成（适合纯静态托管） |
| `npm run preview` | 本地预览生产构建 |

> PWA 生效需先 `npm run build` 生成 Service Worker，再部署到 HTTPS 环境。

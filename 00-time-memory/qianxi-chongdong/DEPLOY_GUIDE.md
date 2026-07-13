# 千禧虫洞 — 部署指南 (Vercel + TiDB Cloud)

> ⚠️ **当前状态（2026-07）**：本指南为**方案参考**，尚未实际部署成功。
> Vercel 部署曾尝试但**失败**，`vercel.app` 域名在国内可能被墙；
> 持久化数据库（TiDB Cloud / MySQL）也未配置。项目目前仅能通过
> 「本地 `npm run dev` + Cloudflare 临时隧道」对外访问（电脑关机即失效）。
> 如要立即可用，请先用 `启动隧道.bat`。

> 部署一次后，生成永久公网链接，手机扫码即可完整体验，
> 电脑完全不需要开机。**永久免费**。
>
> TiDB Cloud 是国产数据库（PingCAP 出品），国内可直接访问，MySQL 完全兼容。

---

## 📋 准备工作

- [ ] 一个 **GitHub 账号**（用来托管代码）
- [ ] 一个 **Vercel 账号**（可以用 GitHub 直接登录）
- [ ] 一个 **TiDB Cloud 账号**（免费 MySQL 数据库）

---

## 第一步：代码上传到 GitHub

### 1.1 在 GitHub 创建仓库

1. 打开 https://github.com/new
2. **仓库名称**：`qianxi-chongdong`（或你喜欢的名字）
3. 设为 **Private**（私有）或 **Public**（公开）都可以
4. 点击 **Create repository**

### 1.2 上传代码

在电脑上打开终端，进入项目目录：

```bash
# 进入项目文件夹
cd d:\桌面\00-time-memories\00-time-memories\00-time-memory\qianxi-chongdong

# 初始化 Git
git init
git add .
git commit -m "🎉 初始化：千禧虫洞全栈项目"

# 关联 GitHub 仓库（替换 YOUR_USERNAME 为你的 GitHub 用户名）
git remote add origin https://github.com/YOUR_USERNAME/qianxi-chongdong.git

# 上传代码
git push -u origin main
```

> 如果 Git 询问凭证，输入你的 GitHub 用户名和 Personal Access Token。
> 创建 Token：GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens

---

## 第二步：创建 TiDB Cloud 数据库

### 2.1 注册并创建数据库

1. 打开 https://tidbcloud.com/ 注册（国内网络可直接访问）
2. 登录后点击 **Create Cluster**
3. 选择 **Serverless Tier**（免费）
4. 填写集群名称：`qianxi-chongdong`
5. 区域选择离你最近的：**AWS Tokyo**（ap-northeast-1，东京）延迟最低
6. 点击 **Create**，等待约 1-2 分钟创建完成

### 2.2 创建数据库表

创建好集群后，需要先建库。在 TiDB Cloud 的 **Chat2Query** 页面执行：

```sql
CREATE DATABASE IF NOT EXISTS qianxi_chongdong
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;
```

### 2.3 获取连接信息

1. 在集群页面，点击 **Connect** 按钮
2. 在 **Connect With** 中选择 **General**
3. 点击 **Generate Password** 生成密码
4. 复制 **Connection String**（格式类似：`mysql://root.xxxxx:password@gateway01.xxxxx.xxx.tidbcloud.com:4000/qianxi_chongdong?ssl={"rejectUnauthorized":true}`）

> ⚠️ **保存好 DATABASE_URL**，下一步需要在 Vercel 中使用。

---

## 第三步：Vercel 部署

### 3.1 导入项目

1. 打开 https://vercel.com/new
2. 点击 **Import Git Repository**
3. 选择你刚上传的 `qianxi-chongdong` 仓库
4. 点击 **Import**

### 3.2 配置环境变量

在 Vercel 配置页面，点击 **Environment Variables** 添加以下变量：

| 名称 | 值 | 说明 |
|------|-----|------|
| `DATABASE_URL` | 上一步复制的连接字符串 | **必填**，TiDB Cloud 数据库连接 |
| `JWT_SECRET` | `qianxi-chongdong-jwt-secret-2026` | JWT 加密密钥，建议改复杂 |
| `ADMIN_USERNAME` | `你的管理员用户名` | 可选，注册此用户名即为管理员 |

> **注意**：Vercel 会自动检测为 **Nuxt.js** 框架，不需要手动更改。

### 3.3 部署

1. 点击 **Deploy** 按钮
2. 等待 2-3 分钟，看到 **Congratulations!** 界面即成功
3. 点击 **Continue to Dashboard**
4. 顶部会显示你的网址：`https://qianxi-chongdong.vercel.app`

### 3.4 以后更新代码

```bash
git add .
git commit -m "更新了XXX功能"
git push
```

Vercel 会自动检测 GitHub 推送，重新构建部署。

---

## 第四步：保存永久二维码

部署成功后，你的网址类似：
```
https://qianxi-chongdong.vercel.app
```

### 生成二维码

访问以下链接（把 URL 替换成你的域名）：

```
https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=https://qianxi-chongdong.vercel.app
```

或者用这个国内可用的二维码工具：https://cli.im/

**保存到手机相册，以后随时扫码直接玩！**

---

## 常见问题

### ❓ TiDB Cloud 会休眠吗？

Serverless 模式下无访问时会自动缩零，但再次请求时会在 1-3 秒内自动唤醒。**不影响使用**，只是第一次请求稍慢。

### ❓ Vercel 国内访问慢？

Vercel 在国内可以访问，但速度可能不理想。如果觉得慢，可以：
- 用 Cloudflare 做反代加速（网上有详细教程）
- 或者使用腾讯云 EdgeOne 加速（免费额度）

### ❓ API 报错 "数据库连接失败"？

1. 在 Vercel Dashboard → Settings → Environment Variables 检查 `DATABASE_URL` 是否正确
2. 确认 TiDB Cloud 中已创建 `qianxi_chongdong` 数据库
3. 首次冷启动需要额外 1-2 秒，刷新即可

### ❓ 怎么在 TiDB Cloud 查看数据？

在 TiDB Cloud 控制台 → **Chat2Query** 页面，可以直接执行 SQL 查询所有数据：
```sql
SELECT * FROM time_messages ORDER BY created_at DESC LIMIT 20;
SELECT * FROM users;
SELECT * FROM stats;
```

### ❓ 如何本地开发？

本地开发不受影响，照常运行：
```bash
npm run dev
```
本地 MySQL 仍然使用独立的 `.env` 文件配置。

---

## 费用说明

| 服务 | 费用 | 限制 |
|------|------|------|
| **GitHub** | 免费 | 不限 |
| **Vercel** | 免费 | 100GB 带宽/月，足够个人项目 |
| **TiDB Cloud** | 免费 | Serverless：5GB 存储 + 5000万次查询/月 |
| **总计** | **¥0/月** | — |

---

## 技术架构

```
┌─────────────────────────────────────┐
│       手机 / 浏览器                   │
│     扫码 → 打开网址                   │
└──────────────┬──────────────────────┘
               │ HTTPS
┌──────────────▼──────────────────────┐
│          Vercel (全球 CDN)           │
│  ┌──────────────────────────────┐   │
│  │  静态资源 (HTML/CSS/JS/MP3)   │   │
│  │  → 全球 CDN 加速              │   │
│  └──────────────────────────────┘   │
│  ┌──────────────────────────────┐   │
│  │  Serverless API 函数          │   │
│  │  → 11 个 API 接口             │   │
│  │  → 冷启动 1-3 秒              │   │
│  └──────────────┬───────────────┘   │
└─────────────────┼──────────────────┘
                  │ mysql2 (SSL加密)
┌─────────────────▼──────────────────┐
│  TiDB Cloud (云端 MySQL 兼容)       │ 🇨🇳 国内可直接访问
│  ┌──────────────────────────────┐   │
│  │  users   ─ 用户账号           │   │
│  │  time_messages ─ 留言弹幕     │   │
│  │  future_letters ─ 未来信      │   │
│  │  user_progress ─ 游戏进度     │   │
│  │  stats  ─ 全站统计            │   │
│  └──────────────────────────────┘   │
└─────────────────────────────────────┘
```

---

**部署完成后告诉我网址，我帮你验证 API 是否正常！** 🎉

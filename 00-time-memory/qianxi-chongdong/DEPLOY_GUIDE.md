# 千禧冲动 — 部署指南 (Vercel + PlanetScale)

> 部署一次后，生成永久公网链接，手机扫码即可完整体验，
> 电脑完全不需要开机。**永久免费**。

---

## 📋 准备工作

- [ ] 一个 **GitHub 账号**（用来托管代码）
- [ ] 一个 **Vercel 账号**（可以用 GitHub 直接登录）
- [ ] 一个 **PlanetScale 账号**（免费 MySQL 数据库）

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
git commit -m "🎉 初始化：千禧冲动全栈项目"

# 关联 GitHub 仓库（替换 YOUR_USERNAME 为你的 GitHub 用户名）
git remote add origin https://github.com/YOUR_USERNAME/qianxi-chongdong.git

# 上传代码
git push -u origin main
```

> 如果 Git 询问凭证，输入你的 GitHub 用户名和 Personal Access Token。
> 创建 Token：GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens

---

## 第二步：创建 PlanetScale 数据库

### 2.1 注册并创建数据库

1. 打开 https://app.planetscale.com/ 注册
2. 点击 **Create database**
3. 名称：`qianxi_chongdong`
4. 区域选择离你最近的（如 `AWS ap-northeast-1` 东京）
5. 点击 **Create Database**

### 2.2 获取连接信息

1. 在数据库页面，点击 **Connect** 按钮
2. 在 **Connect with** 下拉选择 **"General"**
3. 点击 **Create password**，复制显示的密码（⚠️ 只显示一次，请立即保存！）
4. 复制 **DATABASE_URL**（格式类似：`mysql://xxxxx:xxxxx@aws.connect.psdb.cloud/qianxi_chongdong?sslaccept=strict`）

> 保存好你的 DATABASE_URL，下一步需要用。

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
| `DATABASE_URL` | 上一步复制的连接字符串 | **必填**，PlanetScale 数据库连接 |
| `JWT_SECRET` | `qianxi-chongdong-jwt-secret-2026` | JWT 加密密钥，建议改复杂 |
| `ADMIN_USERNAME` | `你的管理员用户名` | 可选，注册此用户名即为管理员 |

> **注意**：Vercel 默认的 Framework Preset 会自动检测为 **Nuxt.js**，不需要手动更改。

### 3.3 部署

1. 点击 **Deploy** 按钮
2. 等待 2-3 分钟，看到 **Congratulations!** 界面即成功
3. 点击 **Continue to Dashboard**
4. 顶部会显示你的网址：`https://qianxi-chongdong.vercel.app`

### 3.4 重新部署（以后代码更新）

```bash
# 修改代码后，提交并推送即可自动部署
git add .
git commit -m "更新了XXX功能"
git push
```

Vercel 会自动检测 GitHub 推送，重新构建部署。

---

## 第四步：生成永久二维码

部署成功后，你的网址是类似这样的：
```
https://qianxi-chongdong.vercel.app
```

### 4.1 生成二维码图片

访问以下网址（替换为你的真实域名）：

```
https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=https://qianxi-chongdong.vercel.app
```

或者用在线工具生成：https://cli.im/

### 4.2 保存二维码

- 截屏保存到手机相册
- 打印出来贴在任何地方
- 分享给朋友

**以后任何时候，任何手机扫这个二维码，就能直接打开项目！**

---

## 常见问题

### ❓ 部署后打开页面一直加载/空白？

- 首次冷启动可能需要 3-10 秒（Vercel Serverless 特性）
- 刷新一次即可

### ❓ API 报错 "数据库连接失败"？

1. 检查 Vercel Dashboard → Settings → Environment Variables 中 `DATABASE_URL` 是否正确
2. 确认 PlanetScale 数据库名称是 `qianxi_chongdong`
3. 在 PlanetScale Dashboard 检查数据库是否处于活跃状态（休眠中需唤醒）

### ❓ PlanetScale 数据库休眠？

PlanetScale 免费版数据库在无访问后会休眠。有以下方式应对：
- 在 PlanetScale Dashboard 点击 **Wake** 按钮手动唤醒
- API 第一次调用会自动唤醒（多等几秒）
- 这是完全正常的，不会影响使用

### ❓ 我想用自定义域名？

在 Vercel Dashboard → Project Settings → Domains 中添加域名（需要有 DNS 管理权限）。

### ❓ 如何本地开发？

本地开发不受影响，照常运行：
```bash
npm run dev
```

本地 MySQL 仍然可以使用独立的 `.env` 文件配置。

---

## 费用说明

| 服务 | 费用 | 限制 |
|------|------|------|
| **GitHub** | 免费 | 不限 |
| **Vercel** | 免费 | 100GB 带宽/月，足够个人项目 |
| **PlanetScale** | 免费 | 5GB 存储，1 个生产数据库 |
| **总计** | **¥0/月** | — |

> 项目使用纯静态页面 + Serverless API，流量消耗极小，免费额度完全够用。

---

## 技术架构

```
┌─────────────────────────────────────┐
│       手机 / 浏览器                   │
│     扫码 → 打开网址                   │
└──────────────┬──────────────────────┘
               │ HTTPS
┌──────────────▼──────────────────────┐
│          Vercel (CDN)               │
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
│     PlanetScale (云端 MySQL)        │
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

## 项目已做的适配修改

为了让项目完美运行在 Vercel + PlanetScale，已做以下适配：

| 修改文件 | 改动内容 |
|----------|---------|
| `server/utils/db.js` | 支持 `DATABASE_URL` 连接字符串；添加 SSL 加密；`JSON` 列改为 `TEXT`（PlanetScale 兼容） |
| `nuxt.config.ts` | 添加 Nitro Vercel preset |
| `.env.vercel` | 新增环境变量模板 |
| `数据库设计.sql` | `user_progress.unlocked_items` 从 JSON 改为 TEXT |

---

**部署完成后，把网址发给我，我帮你生成永久二维码！** 🎉

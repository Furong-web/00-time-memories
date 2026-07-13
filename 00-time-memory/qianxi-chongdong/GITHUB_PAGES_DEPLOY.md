# 千禧虫洞 · GitHub Pages 静态部署（最轻量 · 离线可用）

> ⚠️ **当前状态（2026-07）**：本指南为**方案参考**，仓库虽含对应 workflow，但**尚未实际部署上线**。
> 且其「离线可用」仅指纯静态站点本身断网可打开（账号/进度存浏览器 localStorage）；
> 留言墙/未来信在离线或换设备时读不到他人数据（无后端）。全功能（云端同步）仍需 `DEPLOY_GUIDE.md` 方案。

> 这条路线**不需要后端、不需要数据库、零云成本**，部署后是纯静态站点：
> - 任何人（手机/电脑）扫码即装成 App
> - **断网也能打开、能登录、能玩、进度自动存本地**
> - 真正「像 App 一样」，可分享给朋友

> ⚠️ 与 Vercel 部署的区别：这里**没有云端账号同步**——账号和进度都存在各自浏览器的
> localStorage 里（换设备/清缓存会丢失）。留言墙/未来信在离线时读不到别人发的（弹幕用
> 怀旧短语填充）。如果你要「云端同步 + 跨设备」，请看 `DEPLOY_GUIDE.md`（Vercel + TiDB）。

---

## 一、准备工作

- 一个 **GitHub 账号**
- 本项目代码已 `git init` 并打算推到 GitHub（公开/私有均可）

---

## 二、把代码推到 GitHub

```bash
cd d:\桌面\00-time-memories\00-time-memories\00-time-memory\qianxi-chongdong

git init
git add .
git commit -m "🎉 千禧虫洞 静态版"

# 替换 YOUR_USERNAME 为你的 GitHub 用户名
git remote add origin https://github.com/YOUR_USERNAME/qianxi-chongdong.git
git branch -M main
git push -u origin main
```

> 如果用 **GitHub Project Pages**（网址形如 `https://user.github.io/repo/`），
> 需要改一处：打开 `.github/workflows/deploy.yml`，把
> `NUXT_BASE: '/'` 改成 `NUXT_BASE: '/repo/'`（repo 换成你的仓库名）。
> 用 **User/Org Pages**（`https://user.github.io/`）或自定义域名则**不用改**。

---

## 三、开启 GitHub Pages（自动部署）

1. 打开仓库 → **Settings** → **Pages**（左侧栏）
2. **Build and deployment** → Source 选择 **GitHub Actions**
3. 改完代码 `git push` 到 `main` 分支，GitHub 会自动构建并发布
4. 几分钟后，访问：
   - User Pages：`https://YOUR_USERNAME.github.io`
   - Project Pages：`https://YOUR_USERNAME.github.io/qianxi-chongdong`

---

## 四、安装到手机 / 电脑（PWA）

站点地址是 **HTTPS**，满足 PWA 安装条件：

| 平台 | 操作 |
|------|------|
| 电脑 Chrome / Edge | 地址栏右侧点「安装」图标，或菜单 → 安装应用 |
| Android Chrome | 菜单 →「添加到主屏幕」 |
| iPhone Safari | 分享按钮 →「添加到主屏幕」 |

安装后就是独立 App，**断网也能打开**（Service Worker 已把页面与脚本全部缓存）。

---

## 五、本地预览静态版（可选）

```bash
# 生成静态文件（等同 CI 内的构建）
$env:NUXT_SSG="true"   # PowerShell；bash 用 export NUXT_SSG=true
npm run generate

# 用任意静态服务器预览（不要用 nuxt preview，那是 SSR 模式）
npx serve .output/public
```

---

## 六、工作原理简述

- `nuxt.config.ts` 通过环境变量 `NUXT_SSG=true` 切换为 `ssr:false` 纯静态构建
- PWA 的 `workbox.globPatterns` 已包含 `.js/.html`，**所有代码预缓存** → 离线可开
- `useAuth` 改为「云端优先 + 本地兜底」：检测到无后端时，登录/注册自动走浏览器本地账号
- `useAutoSave` 原本就是本地优先，进度天然离线可用
- GitHub Pages 不支持 SPA 路由，工作流里已把 `index.html` 复制为 `404.html` 做回退

---

## 常见问题

**Q：离线后留言墙是空的？**
A：离线没有云端，弹幕用内置怀旧短语填充；联网时仍读不到别人发的（因为没有后端）。
这是静态版的取舍。想要真实留言同步请用 Vercel 版。

**Q：清了浏览器缓存，进度没了？**
A：静态版的进度存在浏览器 localStorage，清缓存即丢失。可用应用内「导出/导入存档」
（如果有该入口）或在另一设备重新玩。

**Q：为什么部署后页面空白？**
A：多半是子路径问题——Project Pages 没改 `NUXT_BASE`。按第二节改回 `/repo/` 重新部署。

# Outlook Mail Viewer

基于 Microsoft Graph API 的 Outlook 邮件在线查看器。通过刷新令牌（Refresh Token）认证，支持多账号管理、邮件自动刷新，可一键部署至 Vercel 或 Cloudflare Pages。

## 功能特性

- **多账号管理** — 支持批量导入账号，客户端 localStorage 存储，无需配置服务端环境变量
- **邮件浏览** — 收件箱、已发送邮件、草稿箱三个文件夹
- **邮件详情** — 完整 HTML 正文渲染，显示发件人、收件人、时间、附件标识
- **自动刷新** — 可配置刷新间隔（30秒~10分钟），也支持手动刷新
- **OAuth 助手** — 内置 `/oauth` 页面，引导获取新的 Refresh Token
- **未读标记** — 未读邮件加粗显示
- **三栏布局** — 侧边栏（账号/文件夹）→ 邮件列表 → 邮件详情

## 前置准备

### 1. 注册 Azure AD 应用

1. 登录 [Azure Portal](https://portal.azure.com) → **Microsoft Entra ID** → **应用注册** → **新注册**
2. 名称随意填写，受支持的帐户类型选择 **任何组织目录中的帐户和个人 Microsoft 帐户**
3. 重定向 URI 选择 **Web**，填入部署后的域名 + `/oauth`，例如：
   - `https://your-app.vercel.app/oauth`（Vercel）
   - `https://your-app.pages.dev/oauth`（Cloudflare）
   - `http://localhost:3000/oauth`（本地开发）
4. 注册完成后，记下 **应用程序(客户端) ID**（即 `client_id`）

### 2. 获取 Refresh Token

部署完成后，访问网站的 `/oauth` 页面，按步骤操作即可获取 `refresh_token`。也可以自行通过 Microsoft Graph API 的 OAuth 2.0 流程获取。

## 本地开发

```bash
# 克隆项目
git clone https://github.com/zhengwenj/outlook-mail-viewer.git
cd outlook-mail-viewer

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

打开 http://localhost:3000 即可使用。

## 使用方法

### 添加账号

点击侧边栏的 **添加账号** 按钮，在弹出的文本框中粘贴账号信息，每行一个，格式如下：

```
邮箱地址----密码----Client ID----Refresh Token
```

示例：

```
user1@outlook.com----password1----abc123-client-id----xyz789-refresh-token
user2@hotmail.com----password2----def456-client-id----uvw321-refresh-token
```

> 密码字段为备用项，当前认证仅使用 Client ID + Refresh Token 通过 Graph API 获取 Access Token。

### 查看邮件

1. 在侧边栏选择一个账号
2. 点击文件夹（收件箱 / 已发送邮件 / 草稿箱）
3. 邮件列表加载后，点击任意邮件查看详情

### 自动刷新

在邮件列表顶部可以设置自动刷新间隔（关闭 / 30秒 / 1分钟 / 3分钟 / 5分钟 / 10分钟），也可以点击刷新按钮手动拉取最新邮件。

### OAuth 助手

访问 `/oauth` 路径，按页面引导三步操作即可获取新的 Refresh Token：

1. 填入 Client ID，点击授权跳转到 Microsoft 登录页
2. 登录后将回调 URL 中的 `code` 参数粘贴回来
3. 点击获取 Token，得到 `access_token` 和 `refresh_token`

## 部署指南

> **重要**：部署完成后，请前往 `/oauth` 页面获取 Refresh Token，然后再添加账号使用。

### 一键部署到 Vercel

点击下方按钮一键部署：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/zhengwenj/outlook-mail-viewer)

或将本仓库导入 Vercel：

1. 登录 [Vercel](https://vercel.com)，点击 **New Project**
2. Import 你的 GitHub 仓库
3. Framework Preset 选择 **Next.js**（会自动检测）
4. 无需设置环境变量，直接点击 **Deploy**

也可通过命令行部署：

```bash
npx vercel
```

### 一键部署到 Cloudflare Pages

点击下方按钮一键部署：

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/zhengwenj/outlook-mail-viewer)

或通过 Cloudflare Dashboard 手动创建：

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. 选择你的 GitHub 仓库
3. 构建设置填写：
   - **Build command**: `npm run pages:build`
   - **Build output directory**: `.vercel/output/static`
4. 在 **Settings** → **Functions** → **Compatibility flags** 中添加 `nodejs_compat`
5. 点击 **Save and Deploy**

也可通过命令行部署：

```bash
# 构建 Cloudflare Pages 产物
npm run pages:build

# 部署到 Cloudflare Pages
npm run pages:deploy
```

## 技术栈

- **Next.js 15** (App Router) — React 框架
- **React 19** — UI 库
- **Microsoft Graph API v1.0** — 邮件数据接口
- **Edge Runtime** — API 路由使用 Edge Runtime，兼容 Cloudflare Workers
- **@cloudflare/next-on-pages** — Next.js 到 Cloudflare Pages 的构建适配

## 项目结构

```
outlook-mail-viewer/
├── src/
│   ├── app/
│   │   ├── page.tsx              # 主页面（三栏邮件查看器）
│   │   ├── layout.tsx            # 根布局
│   │   ├── globals.css           # 全局样式
│   │   ├── icon.svg              # 网站图标
│   │   ├── oauth/
│   │   │   └── page.tsx          # OAuth 授权助手页面
│   │   └── api/
│   │       ├── emails/route.ts   # 获取邮件列表
│   │       ├── email/route.ts    # 获取邮件详情
│   │       └── oauth/token/route.ts  # OAuth Code 换 Token
│   └── lib/
│       ├── graph.ts              # Microsoft Graph API 封装
│       └── store.ts              # 客户端账号存储（localStorage）
├── vercel.json                   # Vercel 部署配置
├── wrangler.toml                 # Cloudflare 部署配置
└── package.json
```

## License

MIT

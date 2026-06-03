# Vercel + Turso 部署指南

本文说明如何将智赢 GEO 应用部署到 Vercel，并通过 Turso 托管数据库。应用运行时通过 HTTP 访问 Turso，**不在 Vercel 上使用本地 SQLite 文件**。

---

## 架构

```
浏览器 → Vercel (Next.js) → Turso (libSQL)
```

- **Vercel**：托管前端与 Serverless API
- **Turso**：托管 SQLite 兼容数据库
- **连接**：环境变量 `TURSO_DATABASE_URL`、`TURSO_AUTH_TOKEN`

---

## 1. 准备 Turso 数据库

建议创建 **两个库**，避免开发 seed 污染生产：

| 库名示例 | 用途 |
|----------|------|
| `zhiying-geo-dev` | 本地 `.env.local` |
| `zhiying-geo-prod` | Vercel Production |

```bash
turso auth login

# 开发库
turso db create zhiying-geo-dev
turso db show zhiying-geo-dev --url
turso db tokens create zhiying-geo-dev

# 生产库
turso db create zhiying-geo-prod
turso db show zhiying-geo-prod --url
turso db tokens create zhiying-geo-prod
```

将 URL 与 Token 保存到密码管理器；Token 仅显示一次。

---

## 2. 本地开发环境

项目根目录 `.env.local`：

```env
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=eyJ...
AUTH_SECRET=至少32位随机字符串
AI_PROVIDER=mock
```

初始化 **开发库**：

```bash
pnpm db:migrate
pnpm db:seed          # 写入演示账号，仅对 dev 库执行
pnpm db:migration:list  # 确认迁移已全部 Applied
pnpm dev
```

---

## 3. 初始化生产库

将 `.env.local` 临时改为 **prod** 的 `TURSO_*`（或使用 `export` 覆盖），然后：

```bash
pnpm db:migrate
```

是否需要演示数据：

- **需要演示账号**：`pnpm db:seed`（慎用，会写入真实生产库）
- **不需要**：跳过 seed，自行注册或通过管理后台创建用户

完成后把 `.env.local` 改回 dev 凭证。

---

## 4. 配置 Vercel

在 Vercel 项目 → **Settings → Environment Variables**：

| 变量 | Production | Preview（可选） |
|------|--------------|-----------------|
| `TURSO_DATABASE_URL` | prod 库 URL | dev 或独立 preview 库 |
| `TURSO_AUTH_TOKEN` | prod token | 对应 token |
| `AUTH_SECRET` | 长随机串 | 可与 prod 相同或分开 |
| `AI_PROVIDER` | `mock` 或 `openai` | 同左 |
| `OPENAI_*` | 启用 OpenAI 时填写 | 同左 |

也可安装 [Turso Vercel 集成](https://docs.turso.tech/integrations/vercel) 自动注入 `TURSO_*`。

**不要**配置 `DATABASE_URL=file:...`。  
**不要**在 `build` 脚本中执行 `db:migrate` 或 `db:seed`。

---

## 5. 部署应用

1. 将仓库连接到 Vercel（Framework: Next.js）
2. Build Command：`pnpm build`（默认即可）
3. 安装依赖：确保 `package.json` 含 `@libsql/client`，且已移除 `better-sqlite3`
4. Push 触发部署

---

## 6. 部署后验证

- [ ] 打开站点登录页，无 500 / `Missing required env: TURSO_*`
- [ ] 使用演示账号登录（若已 seed）
- [ ] 工作台页面可加载数据

若登录失败：

1. Vercel 环境变量是否与目标 Turso 库一致
2. 是否已对 **该库** 执行 `pnpm db:migrate`
3. 是否需要 `pnpm db:seed`

---

## 7. 日常 schema 变更

1. `pnpm db:migration:new -- <name>` 生成 PG + SQLite 迁移对
2. 编写 `supabase/migrations-sqlite/*.sql`（Turso 使用此目录）
3. 对 dev 库：`pnpm db:migrate` → 验证 → `pnpm dev`
4. 合并后对 prod 库：切换 `TURSO_*` 为 prod → `pnpm db:migrate`

详见 [db-migrations.md](./db-migrations.md)。

---

## 故障排查

| 现象 | 可能原因 |
|------|----------|
| `Missing required env: TURSO_DATABASE_URL` | Vercel 未配置或变量名拼写错误 |
| 登录成功但无数据 | prod 未 migrate / 未 seed |
| 迁移报错 duplicate column | 已对库执行过该版本，检查 `pnpm db:migration:list` |
| 本地正常、Vercel 失败 | 检查 Production 是否指向 prod 库且 token 有效 |

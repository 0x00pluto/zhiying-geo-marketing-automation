# 数据库迁移约定

> 单一事实源、时间戳命名、前滚优先。  
> **生产与本地开发均使用 Turso**，DDL 权威来源为 `supabase/migrations-sqlite/`。

## 目录

| 路径 | 用途 |
|------|------|
| `supabase/migrations-sqlite/` | **Turso / SQLite DDL**（`pnpm db:migrate` 应用到此） |
| `supabase/migrations/` | **PostgreSQL DDL**（可选，Supabase `db push`；与 Turso 部署无直接关系） |
| `src/db/schema/` | Drizzle ORM 类型定义（与 migration 语义对齐，非 DDL 权威） |

**规则**：同一变更建议同时维护 **同名时间戳** 的 PG + SQLite 两个文件（便于未来迁 PG），例如：

- `supabase/migrations/20260531000001_p0_features.sql`
- `supabase/migrations-sqlite/20260531000001_p0_features.sql`

## 环境变量

迁移、seed、应用运行时均需：

```env
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

脚本会优先加载 `.env.local`，再加载 `.env`。

## 常用命令

```bash
# 新建迁移（同时创建 PG + SQLite 占位文件）
pnpm db:migration:new -- add_some_table

# 查看 Turso 上已应用 / 待应用
pnpm db:migration:list

# 对当前 TURSO_* 指向的库应用 migrations-sqlite
pnpm db:migrate

# 填充 / 增量 demo 数据（写入当前 TURSO_* 库，勿对 prod 误跑）
pnpm db:seed

# Drizzle Studio 浏览 Turso 数据
pnpm db:studio
```

**可选 Supabase PG 路径**（需 `supabase link`）：

```bash
pnpm db:migration:list:remote
pnpm db:migration:sync-remote
pnpm db:migrate:supabase
```

## 工作流（四步）

1. `pnpm db:migration:new -- <name>` 生成文件对  
2. 编写 `migrations-sqlite/`（及可选 PG）SQL，对 **dev Turso 库** `pnpm db:migrate` 验证  
3. 若表结构语义变更，同步更新 `src/db/schema/` 与 seed（如需要）  
4. 合并后对 **prod Turso 库** 再执行 `pnpm db:migrate`（见 [deploy-vercel-turso.md](./deploy-vercel-turso.md)）

## Turso 部署要点

- 应用入口 [`src/db/index.ts`](../src/db/index.ts) 使用 `drizzle-orm/libsql/web`，适配 Vercel Serverless。  
- 迁移执行器 [`src/db/migrate.ts`](../src/db/migrate.ts) 使用 `@libsql/client` 连接同一 Turso 库。  
- **不要**在 Vercel build 中自动 `db:migrate` / `db:seed`。  
- 已有旧库首次切换：`db:migrate` 会按表结构引导 `schema_migrations`，避免重复建表。

## 注意事项

- **不要**修改已发布到共享环境的 migration 文件；修复用**新文件**前滚。  
- **不要**裸跑 `supabase migration fetch --yes` 并提交旧文件 diff；用 `db:migration:sync-remote`。  
- `pnpm db:seed` 幂等，但会写入当前 `TURSO_*` 指向的库；生产 seed 需人工决策。

## 可选：Supabase PostgreSQL

若未来改用 Supabase PG 而非 Turso：

1. 确保 `supabase/migrations/` 已包含全部 PG 版 DDL  
2. `supabase link` 指向目标项目  
3. `pnpm db:migration:list:remote` 确认对齐  
4. `pnpm db:migrate:supabase`  
5. 将 `src/db/index.ts` 切换为 Postgres 驱动（独立改造任务）

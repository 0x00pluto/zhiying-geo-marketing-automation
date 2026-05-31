# 数据库迁移约定

> 对齐 [Supabase 工程最佳实践](https://github.com/)：单一事实源、时间戳命名、前滚优先。  
> 当前本地用 **SQLite**，目标部署 **Supabase PostgreSQL**。

## 目录

| 路径 | 用途 |
|------|------|
| `supabase/migrations/` | **PostgreSQL DDL**（Supabase 权威来源，`supabase db push`） |
| `supabase/migrations-sqlite/` | **SQLite DDL**（本地开发，`pnpm db:migrate`） |
| `src/db/schema/` | Drizzle ORM 类型定义（与 migration 语义对齐，非 DDL 权威） |

**规则**：同一变更必须同时维护 **同名时间戳** 的 PG + SQLite 两个文件，例如：

- `supabase/migrations/20260531000001_p0_features.sql`
- `supabase/migrations-sqlite/20260531000001_p0_features.sql`

## 常用命令

```bash
# 新建迁移（同时创建 PG + SQLite 占位文件）
pnpm db:migration:new -- add_some_table

# 查看本地 SQLite 已应用 / 待应用
pnpm db:migration:list

# 应用本地 SQLite 迁移（写入 data/demo.db，追踪表 schema_migrations）
pnpm db:migrate

# 填充 / 增量 demo 数据
pnpm db:seed

# 可选：Drizzle Studio 浏览本地 SQLite 数据
pnpm db:studio
```

**迁到 Supabase 后**（需先 `supabase link`）：

```bash
pnpm db:migration:list:remote    # 对标 supabase migration list
pnpm db:migration:sync-remote    # 仅补远端 branch merge 缺失文件
pnpm db:migrate:supabase         # supabase db push
```

## 工作流（四步）

1. `pnpm db:migration:new -- <name>` 生成文件对  
2. 分别编写 PG / SQLite SQL，本地 `pnpm db:migrate` 验证  
3. 若表结构语义变更，同步更新 `src/db/schema/` 与 seed（如需要）  
4. 合并后：本地 `db:migrate`；Supabase 环境 `db:migrate:supabase`

## 注意事项

- **不要**修改已发布到共享环境的 migration 文件；修复用**新文件**前滚。  
- **不要**裸跑 `supabase migration fetch --yes` 并提交旧文件 diff；用 `db:migration:sync-remote`。  
- 已有旧 Drizzle 迁移库首次切换：`db:migrate` 会自动引导 `schema_migrations`，不会重复建表。

## 从 SQLite 迁到 Supabase 时

1. 确保 `supabase/migrations/` 已包含全部 PG 版 DDL  
2. `supabase link` 指向目标项目  
3. `pnpm db:migration:list:remote` 确认对齐  
4. `pnpm db:migrate:supabase`  
5. 应用层逐步将 `src/db/index.ts` 切换为 Postgres 驱动（后续任务）

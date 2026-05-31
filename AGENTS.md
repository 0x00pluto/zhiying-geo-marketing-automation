<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Database migrations

- DDL 权威来源：`supabase/migrations/`（PostgreSQL / Supabase）与 `supabase/migrations-sqlite/`（本地 SQLite，同名时间戳配对）。
- 新建迁移：`pnpm db:migration:new -- <name>`；本地应用：`pnpm db:migrate`。
- 详见 `docs/db-migrations.md`。

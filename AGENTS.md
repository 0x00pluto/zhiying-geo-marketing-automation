<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Database migrations

- DDL 权威来源（运行时）：`supabase/migrations-sqlite/`（Turso）；可选 PG 配对见 `supabase/migrations/`。
- 新建迁移：`pnpm db:migration:new -- <name>`；应用至 Turso：`pnpm db:migrate`（需 `TURSO_*`）。
- 详见 `docs/db-migrations.md`。

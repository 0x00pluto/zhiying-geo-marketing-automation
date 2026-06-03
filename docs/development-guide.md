# 智赢 GEO 营销自动化管理系统 — 开发指引

面向接手本仓库的开发者，说明本地环境、目录约定、权限模型与常见开发路径。产品需求以 `docs/reference/PRD-智赢GEO营销自动化管理系统.md` 为准。

---

## 1. 项目概览

| 项 | 说明 |
|---|---|
| 产品名称 | 智赢 GEO 营销自动化管理系统 |
| 定位 | 多租户 GEO 营销自动化 SaaS：客户档案 → GEO 诊断 → 策略 → 内容生产 → 监测与知识库 |
| 当前形态 | 全栈 SaaS Demo，数据库统一使用 Turso（libSQL），可部署 Vercel |
| 开发地址 | `http://localhost:3000` |

**技术栈**

- **框架**：Next.js 16（App Router）、React 19、TypeScript
- **UI**：Tailwind CSS 4、shadcn/ui、Recharts
- **数据**：Drizzle ORM + Turso（`@libsql/client` / `drizzle-orm/libsql/web`）
- **认证**：NextAuth v5（JWT Session）
- **AI**：可切换 Mock / OpenAI（`AI_PROVIDER`）
- **PDF**：`@react-pdf/renderer`

> Next.js 16 与常见教程存在 breaking changes，改路由或框架 API 前请先查阅 `node_modules/next/dist/docs/`。

---

## 2. 本地启动

### 2.1 环境要求

- Node.js 20+
- pnpm（推荐）

### 2.2 首次初始化

```bash
# 1. 安装依赖（请在项目根目录手动执行）
pnpm install

# 2. 安装 Turso CLI，创建开发库并复制 .env.example → .env.local（填入 TURSO_*、AUTH_SECRET）

# 3. 应用数据库迁移（写入 Turso 开发库）
pnpm db:migrate

# 4. 写入演示数据（租户、客户、报告、积分等）
pnpm db:seed

# 5. 启动开发服务
pnpm dev
```

浏览器访问 `http://localhost:3000`，使用下方演示账号登录。

### 2.3 常用脚本

| 命令 | 用途 |
|---|---|
| `pnpm dev` | 开发模式 |
| `pnpm build` / `pnpm start` | 生产构建与启动 |
| `pnpm lint` | ESLint |
| `pnpm db:migrate` | 对当前 `TURSO_*` 库应用 migrations-sqlite |
| `pnpm db:seed` | 填充/增量更新演示数据（写入当前 Turso 库） |
| `pnpm db:studio` | Drizzle Studio 浏览 Turso |
| `pnpm db:migration:new -- <name>` | 新建 PG + SQLite 迁移文件对 |

数据库迁移细则见 [db-migrations.md](./db-migrations.md)。

---

## 3. 环境变量

`.env.example` 模板：

```env
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=eyJ...
AUTH_SECRET=change-me-to-a-random-secret-at-least-32-chars
AI_PROVIDER=mock
# AI_PROVIDER=openai
# OPENAI_API_KEY=sk-...
# OPENAI_BASE_URL=https://api.openai.com/v1
```

| 变量 | 说明 |
|---|---|
| `TURSO_DATABASE_URL` | Turso 库 URL（`turso db show <name> --url`） |
| `TURSO_AUTH_TOKEN` | Turso 访问令牌（`turso db tokens create <name>`） |
| `AUTH_SECRET` | NextAuth JWT 签名密钥，至少 32 字符 |
| `AI_PROVIDER` | `mock`（默认）或 `openai` |
| `OPENAI_*` | 启用 OpenAI 时配置 |

迁移与 seed 脚本会优先读取 `.env.local`。生产部署见 [deploy-vercel-turso.md](./deploy-vercel-turso.md)。

---

## 4. 演示账号

执行 `pnpm db:seed` 后可使用：

| 角色 | 邮箱 | 密码 | 入口 |
|---|---|---|---|
| 平台管理员 | `admin@geo-platform.com` | `admin123` | `/admin/tenants` |
| 租户管理员（GEO 服务公司） | `agency@demo.com` | `demo123` | `/` 工作台 |
| 只读访客 | `readonly@demo.com` | `demo123` | 侧栏仅部分菜单 |
| 商家租户管理员 | `merchant@demo.com` | `demo123` | `/` |

`db:seed` 幂等：已有数据时跳过全量写入，仅做增量补丁（如补只读账号）。

---

## 5. 目录结构

```
src/
├── app/                    # App Router 页面
│   ├── (auth)/             # 登录、邀请接受
│   ├── (dashboard)/        # 租户工作台（需 tenantId）
│   ├── (platform)/         # 平台管理（admin）
│   └── api/                # NextAuth、异步任务轮询等
├── actions/                # Server Actions（写操作入口）
├── components/
│   ├── layout/             # 侧栏、顶栏、Shell、面包屑
│   ├── ui/                 # shadcn 基础组件
│   ├── credits/            # 积分确认、余额不足提示
│   └── shared/             # PageHeader、ForbiddenView 等
├── config/
│   └── app-nav.ts          # 侧栏导航 + 面包屑 + 菜单权限过滤
├── db/
│   ├── schema/             # Drizzle 表定义（与 migration 语义对齐）
│   ├── migrate.ts          # Turso 迁移执行器（migrations-sqlite）
│   ├── seed.ts             # 演示数据
│   └── index.ts            # DB 连接
├── lib/
│   ├── auth/               # NextAuth 配置、Session 工具
│   ├── rbac/               # 角色与权限矩阵
│   ├── ai/                 # AI Provider（Mock / OpenAI）
│   ├── credits/            # 扣点、套餐、错误文案
│   ├── jobs/               # 异步任务（报告生成、批量 Q&A）
│   ├── pdf/                # PDF 导出
│   ├── brand.ts            # 产品品牌文案（全站统一）
│   └── ...
└── proxy.ts                # Next.js 16 鉴权 proxy（原 middleware 角色）

docs/
├── development-guide.md    # 本文件
├── db-migrations.md        # 数据库迁移约定
└── reference/              # PRD、访谈记录、解读示例 HTML

supabase/
├── migrations/             # PostgreSQL DDL（Supabase 权威）
└── migrations-sqlite/      # Turso / SQLite DDL（与 PG 同名时间戳配对）
```

---

## 6. 路由与布局

### 6.1 路由分组

| 分组 | 路径前缀 | Layout | 说明 |
|---|---|---|---|
| `(auth)` | `/login`, `/invite/*` | 居中卡片 | 未登录可访问 |
| `(dashboard)` | `/`, `/clients`, `/reports`… | `AppShell` | 租户用户，需 `tenantId` |
| `(platform)` | `/admin/*` | `PlatformShell` | 平台管理员 |

鉴权由 `src/proxy.ts`（NextAuth `auth`）统一拦截；未登录访问受保护路由会跳转 `/login`。

### 6.2 核心业务路径（租户侧）

| 模块 | 路径 | 主要 Action |
|---|---|---|
| 概览 | `/` | — |
| 客户 | `/clients`, `/clients/[id]` | `actions/clients.ts` |
| GEO 报告 | `/reports`, `/reports/new`, `/reports/[id]` | `actions/reports.ts` |
| 营销目标 | `/campaigns` | `actions/campaigns.ts` |
| 发布策略 | `/strategies/[id]` | `actions/strategies.ts` |
| 内容生产 | `/contents` | `actions/contents.ts` |
| 效果监测 | `/monitoring` | `actions/monitoring.ts` |
| 收录看板 | `/analytics` | `actions/probes.ts` |
| 知识库 | `/knowledge` | `actions/knowledge.ts` |
| 积分中心 | `/credits` | `actions/credits.ts` |
| 成员设置 | `/settings` | `actions/settings.ts` |

平台侧：`/admin/tenants`、`/admin/pricing`、`/admin/credits`。

---

## 7. 认证与权限（RBAC）

### 7.1 Session

- 策略：JWT（`authConfig.session.strategy = "jwt"`）
- Session 字段：`id`, `email`, `name`, `tenantId`, `roles[]`, `isPlatformAdmin`
- 服务端取会话：
  - `requireTenantSession()` — 租户页必用
  - `requirePlatformSession()` — 平台管理页
  - `verifySession()` — 仅需登录

### 7.2 权限检查

权限定义在 `src/lib/rbac/permissions.ts`：

- **Action**：如 `report.generate`、`content.edit`、`probe.manage`
- **Role**：`TENANT_ADMIN`、`STRATEGY_EDITOR`、`CONTENT_EDITOR`、`MONITOR`、`READONLY` 等
- 服务端：`requirePermission(roles, action)`（在 Action 内调用）
- 前端侧栏：`src/config/app-nav.ts` 的 `filterNavGroupsForRoles()` 按权限隐藏菜单

只读账号（`READONLY`）特殊规则：可浏览「内容生产」列表，但写操作会被 Action 层拦截。

### 7.3 新增页面时的权限清单

1. 在 `permissions.ts` 确认所需 `Action` 与角色映射
2. 在 `app-nav.ts` 为菜单项配置 `permission` / `permissions`
3. 在对应 Server Action 开头调用 `requirePermission`
4. 客户端写操作配合 `read-only-context` 或按钮 `disabled`

---

## 8. 数据层开发

### 8.1 Schema 与迁移

- **DDL 权威**：`supabase/migrations/` + `supabase/migrations-sqlite/`（同名时间戳）
- **类型定义**：`src/db/schema/`（Drizzle，便于查询与 seed）
- 变更表结构时：**不要改已发布的 migration**，用新文件前滚

### 8.2 典型流程

```bash
pnpm db:migration:new -- add_xxx_table
# 编辑 supabase/migrations/...sql 与 migrations-sqlite/...sql
pnpm db:migrate
# 同步更新 src/db/schema/ 与 seed（如需要）
```

### 8.3 查询约定

- 租户数据查询必须带 `tenantId` 条件（从 session 取）
- 时间戳字段多为 ISO 字符串（`new Date().toISOString()`）
- JSON 字段（角色、配置等）存字符串，读取时用 `JSON.parse`

---

## 9. Server Actions 约定

所有变更型逻辑放在 `src/actions/*.ts`，文件顶部 `"use server"`。

**推荐模式：**

```typescript
"use server";

import { revalidatePath } from "next/cache";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";

export async function createSomething(input: { ... }) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "client.manage");

  // 1. 校验输入
  // 2. 写库（带 tenantId）
  // 3. 可选：logAudit、扣积分
  // 4. revalidatePath("/xxx");

  return { id };
}
```

**积分相关操作**：先 `previewDeduct` / 前端确认，再 `confirmDeduct`；失败时 `refundDeduct`。参考 `src/lib/credits/service.ts`。

**长耗时 AI 任务**：通过 `src/lib/jobs/service.ts` 创建 `asyncJobs`，前端用 `AsyncJobPoller` 轮询 `/api/jobs/[id]`。

---

## 10. 前端与 UI 约定

### 10.1 布局组件

| 组件 | 路径 | 用途 |
|---|---|---|
| `AppShell` | `components/layout/app-shell.tsx` | 租户顶栏 + 侧栏 + 内容区 |
| `PlatformShell` | `components/layout/platform-shell.tsx` | 平台管理布局 |
| `PageHeader` | `components/shared/page-header.tsx` | 页面描述 + 操作区（无重复大标题） |
| `app-nav.ts` | `config/app-nav.ts` | 导航与面包屑唯一数据源 |

内容区内边距由 Shell 统一：`px-5 pt-2 pb-5`，页面内不要再套 `p-6`。

### 10.2 品牌文案

统一从 `src/lib/brand.ts` 引用：

- `PRODUCT_NAME` — 全名（登录页、`<title>`、PDF 页眉）
- `PRODUCT_SHORT_NAME` — 顶栏简称
- `PRODUCT_TAGLINE` — 站点 description

### 10.3 shadcn / 图表

- UI 组件在 `src/components/ui/`
- 图表使用 `ChartContainer` + Recharts；颜色用 `var(--chart-1)`，**不要**写 `hsl(var(--chart-1))`（当前主题为 oklch，会渲染失败）
- 固定高度图表容器建议：`className="aspect-auto h-[300px] w-full"`

### 10.4 页面拆分

- `page.tsx` — Server Component，取数、权限、布局
- `*-client.tsx` — 交互、表单、toast、轮询

---

## 11. AI 接入

入口：`getAIProvider()`（`src/lib/ai/index.ts`）

| `AI_PROVIDER` | 行为 |
|---|---|
| `mock`（默认） | `MockAIProvider`，本地可离线演示 |
| `openai` + `OPENAI_API_KEY` | 调用 OpenAI；部分能力解析失败时回退 Mock |

能力包括：GEO 报告、策略初稿、模拟提问、Q&A/新闻稿、监测汇总等。类型定义见 `src/lib/ai/types.ts`。

---

## 12. 常见开发任务

### 12.1 新增一个租户功能页

1. 在 `src/app/(dashboard)/<module>/page.tsx` 创建路由
2. 在 `app-nav.ts` 增加菜单项与权限
3. 在 `actions/` 实现 Server Actions
4. 如需新表：`db:migration:new` → 改 schema → migrate → seed 样例
5. 在 Action 中 `revalidatePath` 刷新列表

### 12.2 修改扣点规则

- 全局规则表：`credit_rules`（seed 中有默认值）
- 租户覆盖：平台「扣点定价」页 / `actions/platform.ts`
- 前端扣点预览：`useCreditConfirm` hook

### 12.3 导出 PDF

-  branded 页眉页脚：`src/lib/pdf/branded-document.tsx`
- GEO 报告：`geo-report-document.tsx`
- 监测报告：`monitor-report-document.tsx`
- 下载工具：`src/lib/pdf/download-pdf.ts`

### 12.4 审计日志

写操作后可调用 `logAudit()`（`src/lib/audit/log.ts`），在 `/audit` 页查看。

---

## 13. 代码规范（简要）

- **KISS**：优先小步改动，避免过度抽象
- **租户隔离**：任何查询/写入必须校验 `tenantId`
- **权限双保险**：侧栏过滤 + Action 层 `requirePermission`
- **品牌一致**：界面产品名只用 `brand.ts` 常量
- **迁移双轨**：PG 与 SQLite migration 同步维护

---

## 14. 相关文档

| 文档 | 说明 |
|---|---|
| [db-migrations.md](./db-migrations.md) | 迁移目录与 Turso 命令 |
| [deploy-vercel-turso.md](./deploy-vercel-turso.md) | Vercel + Turso 部署与 prod 初始化 |
| [reference/PRD-智赢GEO营销自动化管理系统.md](./reference/PRD-智赢GEO营销自动化管理系统.md) | 产品需求与用户故事 |
| [reference/系统沟通记录.md](./reference/系统沟通记录.md) | 产品访谈与决策背景 |
| [reference/prd-解读示例/](./reference/prd-解读示例/) | PRD 可视化解读 HTML |
| [AGENTS.md](../AGENTS.md) | AI Agent 协作约定（Next.js 16、迁移摘要） |

---

## 15. 已知限制与后续方向

- `supabase/migrations/`（PostgreSQL）与 `migrations-sqlite/` 建议双轨维护；当前运行时仅使用 Turso
- 邮件发送为日志模拟（`src/lib/email/send-invite.ts`），生产需接 SMTP/第三方
- 部分能力为 UI + Mock 实现（外部集成同步、MFA 等），见 PRD 优先级
- 直接输入 URL 访问无权限页面仍可能触发服务端错误；侧栏已按权限隐藏入口

如有疑问，先查 PRD 对应模块编号，再在 `src/actions/` 与 `src/app/(dashboard)/` 下定位实现。

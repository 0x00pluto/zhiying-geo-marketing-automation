# Zhiying GEO Marketing Automation

智赢 GEO 营销自动化管理系统 — 多租户 B2B SaaS，面向生成式搜索引擎优化（GEO）的内容生产与策略管理。

## 技术栈

Next.js 16 · React 19 · TypeScript · Drizzle ORM · Turso (libSQL) · NextAuth · Vercel

## 快速开始

```bash
pnpm install
```

1. 安装 [Turso CLI](https://docs.turso.tech/cli) 并登录，创建开发库（建议与生产分开）：

```bash
turso auth login
turso db create zhiying-geo-dev
turso db show zhiying-geo-dev --url
turso db tokens create zhiying-geo-dev
```

2. 配置环境变量并初始化数据库：

```bash
cp .env.example .env.local   # 填入 TURSO_* 与 AUTH_SECRET
pnpm db:migrate
pnpm db:seed
pnpm dev
```

访问 http://localhost:3000

## 演示账号

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 平台管理员 | admin@geo-platform.com | admin123 |
| 租户管理员 | agency@demo.com | demo123 |
| 商家租户 | merchant@demo.com | demo123 |

## 文档

- [开发指引](./docs/development-guide.md)
- [Vercel + Turso 部署](./docs/deploy-vercel-turso.md)
- [数据库迁移](./docs/db-migrations.md)
- [产品 PRD](./docs/reference/PRD-智赢GEO营销自动化管理系统.md)

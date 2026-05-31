#!/usr/bin/env node
/**
 * 创建一对迁移文件（Supabase PostgreSQL + 本地 SQLite），文件名时间戳保持一致。
 * 用法: pnpm run db:migration:new -- add_invoice_table
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const pgDir = path.join(repoRoot, "supabase", "migrations");
const sqliteDir = path.join(repoRoot, "supabase", "migrations-sqlite");

function pad2(n) {
  return String(n).padStart(2, "0");
}

function localMigrationStamp() {
  const d = new Date();
  return (
    `${d.getFullYear()}` +
    pad2(d.getMonth() + 1) +
    pad2(d.getDate()) +
    pad2(d.getHours()) +
    pad2(d.getMinutes()) +
    pad2(d.getSeconds())
  );
}

function sanitizeMigrationName(raw) {
  return raw
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

function usage() {
  console.error("用法: pnpm run db:migration:new -- <migration_name>");
  console.error("示例: pnpm run db:migration:new -- add_user_prefs");
}

const rawName = process.argv.slice(2).join("_").trim();
if (!rawName) {
  usage();
  process.exit(1);
}

const safeName = sanitizeMigrationName(rawName);
if (!safeName) {
  console.error("错误: 迁移名称清洗后为空。");
  process.exit(1);
}

const stamp = localMigrationStamp();
const fileName = `${stamp}_${safeName}.sql`;
const pgPath = path.join(pgDir, fileName);
const sqlitePath = path.join(sqliteDir, fileName);

if (fs.existsSync(pgPath) || fs.existsSync(sqlitePath)) {
  console.error(`错误: 迁移文件已存在: ${fileName}`);
  process.exit(1);
}

fs.mkdirSync(pgDir, { recursive: true });
fs.mkdirSync(sqliteDir, { recursive: true });

const pgBody = `-- ${safeName}
-- Target: Supabase (PostgreSQL)
-- 约定: 一次 PR / 一次业务意图；只写可进 Git 的 DDL，不写密钥。
-- TODO: 在此编写 PostgreSQL SQL

`;
const sqliteBody = `-- ${safeName}
-- Target: SQLite (local dev)
-- 文件名时间戳须与 supabase/migrations/ 中同名文件一致。
-- TODO: 在此编写 SQLite SQL（语法可与 PG 版不同，语义须对齐）

`;

fs.writeFileSync(pgPath, pgBody, "utf8");
fs.writeFileSync(sqlitePath, sqliteBody, "utf8");

console.log(`已创建 PostgreSQL: supabase/migrations/${fileName}`);
console.log(`已创建 SQLite:     supabase/migrations-sqlite/${fileName}`);

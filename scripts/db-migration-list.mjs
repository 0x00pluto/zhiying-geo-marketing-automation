#!/usr/bin/env node
/**
 * 列出 SQLite 本地迁移对齐情况（对标 Supabase migration list 的 Local 列）。
 * 远端 Supabase 对齐请使用: pnpm db:migration:list:remote
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const sqliteMigrationsDir = path.join(repoRoot, "supabase", "migrations-sqlite");
const pgMigrationsDir = path.join(repoRoot, "supabase", "migrations");

const dbPath =
  process.env.DATABASE_URL?.replace("file:", "") ??
  path.join(repoRoot, "data", "demo.db");

function listSqlFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

function getAppliedVersions(db) {
  const table = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='schema_migrations'"
    )
    .get();
  if (!table) return new Set();
  const rows = db
    .prepare("SELECT version FROM schema_migrations ORDER BY version")
    .all();
  return new Set(rows.map((r) => r.version));
}

const sqliteFiles = listSqlFiles(sqliteMigrationsDir);
const pgFiles = listSqlFiles(pgMigrationsDir);
const pgSet = new Set(pgFiles.map((f) => f.replace(/\.sql$/, "")));

let applied = new Set();
if (fs.existsSync(dbPath)) {
  const db = new Database(dbPath, { readonly: true });
  applied = getAppliedVersions(db);
  db.close();
}

console.log("SQLite 本地迁移（supabase/migrations-sqlite/）\n");
console.log("Applied | Version");
console.log("--------|--------");

for (const file of sqliteFiles) {
  const version = file.replace(/\.sql$/, "");
  const mark = applied.has(version) ? "   ✓   " : "       ";
  const pgMissing = pgSet.has(version) ? "" : "  ⚠ 缺少 PG 配对";
  console.log(`${mark}| ${version}${pgMissing}`);
}

const pending = sqliteFiles.filter(
  (f) => !applied.has(f.replace(/\.sql$/, ""))
);
console.log("");
console.log(`共 ${sqliteFiles.length} 个文件，已应用 ${applied.size}，待应用 ${pending.length}`);

if (pgFiles.length !== sqliteFiles.length) {
  console.log(
    `\n注意: PG(${pgFiles.length}) 与 SQLite(${sqliteFiles.length}) 文件数量不一致，请保持同名配对。`
  );
}

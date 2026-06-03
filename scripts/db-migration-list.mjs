#!/usr/bin/env node
/**
 * 列出 Turso 上已应用 / 待应用的 SQLite 迁移（supabase/migrations-sqlite/）。
 * 远端 Supabase PG 对齐请使用: pnpm db:migration:list:remote
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { createClient } from "@libsql/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const sqliteMigrationsDir = path.join(repoRoot, "supabase", "migrations-sqlite");
const pgMigrationsDir = path.join(repoRoot, "supabase", "migrations");

dotenv.config({ path: path.join(repoRoot, ".env.local") });
dotenv.config({ path: path.join(repoRoot, ".env") });

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing required env: ${name}`);
    process.exit(1);
  }
  return value;
}

function listSqlFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

async function getAppliedVersions(client) {
  const tableCheck = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='schema_migrations'"
  );
  if (tableCheck.rows.length === 0) return new Set();

  const result = await client.execute(
    "SELECT version FROM schema_migrations ORDER BY version"
  );
  return new Set(result.rows.map((r) => String(r.version)));
}

const sqliteFiles = listSqlFiles(sqliteMigrationsDir);
const pgFiles = listSqlFiles(pgMigrationsDir);
const pgSet = new Set(pgFiles.map((f) => f.replace(/\.sql$/, "")));

const client = createClient({
  url: requireEnv("TURSO_DATABASE_URL"),
  authToken: requireEnv("TURSO_AUTH_TOKEN"),
});

let applied = new Set();
try {
  applied = await getAppliedVersions(client);
} finally {
  client.close();
}

console.log("Turso 迁移（supabase/migrations-sqlite/）\n");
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
console.log(
  `共 ${sqliteFiles.length} 个文件，已应用 ${applied.size}，待应用 ${pending.length}`
);

if (pgFiles.length !== sqliteFiles.length) {
  console.log(
    `\n注意: PG(${pgFiles.length}) 与 SQLite(${sqliteFiles.length}) 文件数量不一致，请保持同名配对。`
  );
}

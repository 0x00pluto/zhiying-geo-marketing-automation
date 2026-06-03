import dotenv from "dotenv";
import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

dotenv.config({ path: ".env.local" });
dotenv.config();

const repoRoot = process.cwd();
const migrationsDir = path.join(repoRoot, "supabase", "migrations-sqlite");

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

function createTursoClient(): Client {
  return createClient({
    url: requireEnv("TURSO_DATABASE_URL"),
    authToken: requireEnv("TURSO_AUTH_TOKEN"),
  });
}

function listMigrationFiles() {
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(
      `迁移目录不存在: ${migrationsDir}\n请使用 pnpm db:migration:new 创建迁移。`
    );
  }
  return fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

function splitStatements(sql: string) {
  return sql
    .split(/-->\s*statement-breakpoint/)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function ensureSchemaMigrations(client: Client) {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);
}

async function getAppliedVersions(client: Client) {
  const result = await client.execute(
    "SELECT version FROM schema_migrations ORDER BY version"
  );
  return new Set(result.rows.map((r) => String(r.version)));
}

async function columnExists(client: Client, table: string, column: string) {
  const result = await client.execute(`PRAGMA table_info(${table})`);
  return result.rows.some((r) => String(r.name) === column);
}

async function tableExists(client: Client, table: string) {
  const result = await client.execute({
    sql: "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
    args: [table],
  });
  return result.rows.length > 0;
}

/** 按库内真实结构判断哪些 migration 已生效，避免「只引导、不执行」 */
async function migrationsAlreadyApplied(client: Client, version: string) {
  if (version.endsWith("initial_schema")) {
    return tableExists(client, "tenants");
  }
  if (version.endsWith("p0_features")) {
    return (
      (await columnExists(client, "tenants", "package_plan")) &&
      (await columnExists(client, "contents", "suggested_channel_ids")) &&
      (await tableExists(client, "client_attachments"))
    );
  }
  return false;
}

/** 从旧 Drizzle 迁移或已有表结构引导到新版本追踪，避免重复建表 */
async function bootstrapExistingDatabase(
  client: Client,
  migrationFiles: string[]
) {
  const applied = await getAppliedVersions(client);
  if (applied.size > 0) return;

  const hasTenants = await tableExists(client, "tenants");
  const hasDrizzle = await tableExists(client, "__drizzle_migrations");

  if (!hasTenants && !hasDrizzle) return;

  const ts = new Date().toISOString();
  const toInsert: string[] = [];

  for (const file of migrationFiles) {
    const version = file.replace(/\.sql$/, "");
    if (await migrationsAlreadyApplied(client, version)) {
      toInsert.push(version);
    }
  }

  if (toInsert.length === 0) return;

  await client.batch(
    toInsert.map((version) => ({
      sql: "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
      args: [version, ts],
    })),
    "write"
  );

  console.log(`已从现有数据库引导 schema_migrations（${toInsert.length} 条）。`);
}

async function applyMigration(client: Client, fileName: string) {
  const filePath = path.join(migrationsDir, fileName);
  const sql = fs.readFileSync(filePath, "utf8");
  const statements = splitStatements(sql);
  const version = fileName.replace(/\.sql$/, "");
  const appliedAt = new Date().toISOString();

  await client.batch(
    [
      ...statements.map((statement) => ({ sql: statement })),
      {
        sql: "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
        args: [version, appliedAt],
      },
    ],
    "write"
  );

  console.log(`Applied: ${version}`);
}

async function main() {
  const client = createTursoClient();

  await ensureSchemaMigrations(client);
  const migrationFiles = listMigrationFiles();
  await bootstrapExistingDatabase(client, migrationFiles);

  const applied = await getAppliedVersions(client);
  const pending = migrationFiles.filter(
    (f) => !applied.has(f.replace(/\.sql$/, ""))
  );

  if (pending.length === 0) {
    console.log("Migrations up to date.");
    client.close();
    return;
  }

  await client.execute("PRAGMA foreign_keys = OFF");
  try {
    for (const file of pending) {
      await applyMigration(client, file);
    }
  } finally {
    await client.execute("PRAGMA foreign_keys = ON");
    client.close();
  }

  console.log(`Migrations completed (${pending.length} applied).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import "dotenv/config";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const migrationsDir = path.join(repoRoot, "supabase", "migrations-sqlite");

const dbPath =
  process.env.DATABASE_URL?.replace("file:", "") ??
  path.join(repoRoot, "data", "demo.db");

const dir = path.dirname(dbPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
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

function ensureSchemaMigrations(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);
}

function getAppliedVersions(db: Database.Database) {
  return new Set(
    (
      db
        .prepare("SELECT version FROM schema_migrations ORDER BY version")
        .all() as Array<{ version: string }>
    ).map((r) => r.version)
  );
}

function columnExists(
  db: Database.Database,
  table: string,
  column: string
) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string;
  }>;
  return cols.some((c) => c.name === column);
}

function tableExists(db: Database.Database, table: string) {
  return !!db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name=?"
    )
    .get(table);
}

/** 按库内真实结构判断哪些 migration 已生效，避免「只引导、不执行」 */
function migrationsAlreadyApplied(
  db: Database.Database,
  version: string
) {
  if (version.endsWith("initial_schema")) {
    return tableExists(db, "tenants");
  }
  if (version.endsWith("p0_features")) {
    return (
      columnExists(db, "tenants", "package_plan") &&
      columnExists(db, "contents", "suggested_channel_ids") &&
      tableExists(db, "client_attachments")
    );
  }
  return false;
}

/** 从旧 Drizzle 迁移或已有表结构引导到新版本追踪，避免重复建表 */
function bootstrapExistingDatabase(
  db: Database.Database,
  migrationFiles: string[]
) {
  const applied = getAppliedVersions(db);
  if (applied.size > 0) return;

  const hasTenants = tableExists(db, "tenants");
  const hasDrizzle = tableExists(db, "__drizzle_migrations");

  if (!hasTenants && !hasDrizzle) return;

  const ts = new Date().toISOString();
  const insert = db.prepare(
    "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)"
  );

  const bootstrap = db.transaction(() => {
    for (const file of migrationFiles) {
      const version = file.replace(/\.sql$/, "");
      if (migrationsAlreadyApplied(db, version)) {
        insert.run(version, ts);
      }
    }
  });

  bootstrap();
  const count = getAppliedVersions(db).size;
  if (count > 0) {
    console.log(`已从现有数据库引导 schema_migrations（${count} 条）。`);
  }
}

function applyMigration(db: Database.Database, fileName: string) {
  const filePath = path.join(migrationsDir, fileName);
  const sql = fs.readFileSync(filePath, "utf8");
  const statements = splitStatements(sql);
  const version = fileName.replace(/\.sql$/, "");
  const appliedAt = new Date().toISOString();

  const run = db.transaction(() => {
    for (const statement of statements) {
      db.exec(statement);
    }
    db.prepare(
      "INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)"
    ).run(version, appliedAt);
  });

  run();
  console.log(`Applied: ${version}`);
}

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");

ensureSchemaMigrations(sqlite);
const migrationFiles = listMigrationFiles();
bootstrapExistingDatabase(sqlite, migrationFiles);

const applied = getAppliedVersions(sqlite);
const pending = migrationFiles.filter(
  (f) => !applied.has(f.replace(/\.sql$/, ""))
);

if (pending.length === 0) {
  console.log("Migrations up to date.");
  sqlite.close();
  process.exit(0);
}

sqlite.pragma("foreign_keys = OFF");
try {
  for (const file of pending) {
    applyMigration(sqlite, file);
  }
} finally {
  sqlite.pragma("foreign_keys = ON");
  sqlite.close();
}

console.log(`Migrations completed (${pending.length} applied).`);

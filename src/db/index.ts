import { drizzle } from "drizzle-orm/libsql/web";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env: ${name}`);
  }
  return value;
}

let instance: LibSQLDatabase<typeof schema> | null = null;

function getDb(): LibSQLDatabase<typeof schema> {
  if (!instance) {
    instance = drizzle({
      connection: {
        url: requireEnv("TURSO_DATABASE_URL"),
        authToken: requireEnv("TURSO_AUTH_TOKEN"),
      },
      schema,
    });
  }
  return instance;
}

/** 延迟连接 Turso，避免在未配置 TURSO_* 时于 import 阶段抛错 */
export const db = new Proxy({} as LibSQLDatabase<typeof schema>, {
  get(_target, prop, receiver) {
    const real = getDb();
    const value = Reflect.get(real, prop, receiver);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export type Db = LibSQLDatabase<typeof schema>;

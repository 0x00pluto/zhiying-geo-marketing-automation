import { defineConfig } from "drizzle-kit";

/** Drizzle Kit 仅用于 db:studio 浏览数据；DDL 见 supabase/migrations/ */
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema/index.ts",
  out: "./.drizzle-kit",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "file:./data/demo.db",
  },
});

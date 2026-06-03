import { defineConfig } from "drizzle-kit";

/** Drizzle Kit 用于 db:studio；DDL 见 supabase/migrations-sqlite/ */
export default defineConfig({
  dialect: "turso",
  schema: "./src/db/schema/index.ts",
  out: "./.drizzle-kit",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});

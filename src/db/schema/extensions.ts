import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const sourceImports = sqliteTable("source_imports", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id"),
  url: text("url"),
  fileName: text("file_name"),
  status: text("status").notNull().default("pending"),
  qualityScore: integer("quality_score"),
  createdAt: text("created_at").notNull(),
});

export const sourceRecords = sqliteTable("source_records", {
  id: text("id").primaryKey(),
  importId: text("import_id").notNull(),
  title: text("title"),
  body: text("body"),
  publishedAt: text("published_at"),
  organization: text("organization"),
  department: text("department"),
  product: text("product"),
  region: text("region"),
  createdAt: text("created_at").notNull(),
});

export const knowledgeDocuments = sqliteTable("knowledge_documents", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id"),
  title: text("title").notNull(),
  fileName: text("file_name"),
  content: text("content"),
  version: integer("version").notNull().default(1),
  status: text("status").notNull().default("active"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const knowledgeChunks = sqliteTable("knowledge_chunks", {
  id: text("id").primaryKey(),
  documentId: text("document_id").notNull(),
  content: text("content").notNull(),
  chunkIndex: integer("chunk_index").notNull(),
  createdAt: text("created_at").notNull(),
});

export const probeTasks = sqliteTable("probe_tasks", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  question: text("question").notNull(),
  platform: text("platform").notNull(),
  cron: text("cron").notNull().default("0 9 * * 1"),
  status: text("status").notNull().default("active"),
  createdAt: text("created_at").notNull(),
});

export const probeResults = sqliteTable("probe_results", {
  id: text("id").primaryKey(),
  taskId: text("task_id").notNull(),
  mentioned: integer("mentioned", { mode: "boolean" }).notNull(),
  position: text("position"),
  rawResponse: text("raw_response"),
  probedAt: text("probed_at").notNull(),
});

export const hallucinationFlags = sqliteTable("hallucination_flags", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  claim: text("claim").notNull(),
  factCheck: text("fact_check"),
  suggestion: text("suggestion"),
  status: text("status").notNull().default("open"),
  createdAt: text("created_at").notNull(),
});

export const integrationConfigs = sqliteTable("integration_configs", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  type: text("type").notNull(), // crm | website | knowledge_api
  name: text("name").notNull(),
  config: text("config"), // JSON
  enabled: integer("enabled", { mode: "boolean" }).notNull().default(false),
  webhookUrl: text("webhook_url"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const syncLogs = sqliteTable("sync_logs", {
  id: text("id").primaryKey(),
  integrationId: text("integration_id").notNull(),
  status: text("status").notNull(),
  message: text("message"),
  createdAt: text("created_at").notNull(),
});

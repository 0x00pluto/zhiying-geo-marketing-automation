import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const creditAccounts = sqliteTable("credit_accounts", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull().unique(),
  balance: integer("balance").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
});

export const creditTransactions = sqliteTable("credit_transactions", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  type: text("type").notNull(), // recharge | deduct | refund | pre_deduct
  operation: text("operation"),
  amount: integer("amount").notNull(),
  balanceAfter: integer("balance_after").notNull(),
  status: text("status").notNull().default("confirmed"), // pending | confirmed | refunded
  referenceId: text("reference_id"),
  operatorId: text("operator_id"),
  note: text("note"),
  createdAt: text("created_at").notNull(),
});

export const creditRules = sqliteTable("credit_rules", {
  id: text("id").primaryKey(),
  operation: text("operation").notNull().unique(),
  label: text("label").notNull(),
  points: integer("points").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const tenantRuleOverrides = sqliteTable("tenant_rule_overrides", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  operation: text("operation").notNull(),
  points: integer("points").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const monitorTasks = sqliteTable("monitor_tasks", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  questionId: text("question_id"),
  question: text("question").notNull(),
  platform: text("platform").notNull(),
  cycle: text("cycle").notNull().default("weekly"),
  status: text("status").notNull().default("active"),
  createdAt: text("created_at").notNull(),
});

export const monitorRecords = sqliteTable("monitor_records", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  taskId: text("task_id").notNull(),
  position: text("position").notNull(), // top3 | top5 | appeared | not_appeared
  screenshotUrl: text("screenshot_url"),
  note: text("note"),
  isNegative: integer("is_negative", { mode: "boolean" }).default(false),
  recordedBy: text("recorded_by"),
  recordedAt: text("recorded_at").notNull(),
});

export const negativeEvents = sqliteTable("negative_events", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  monitorRecordId: text("monitor_record_id"),
  summary: text("summary").notNull(),
  severity: text("severity").notNull().default("medium"), // low | medium | high
  status: text("status").notNull().default("new"), // new | notified | archived
  source: text("source"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull(),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const asyncJobs = sqliteTable("async_jobs", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  type: text("type").notNull(),
  status: text("status").notNull().default("pending"), // pending | processing | completed | failed
  progress: integer("progress").notNull().default(0),
  input: text("input"),
  output: text("output"),
  error: text("error"),
  createdBy: text("created_by"),
  createdAt: text("created_at").notNull(),
  completedAt: text("completed_at"),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id"),
  userId: text("user_id"),
  action: text("action").notNull(),
  resource: text("resource"),
  resourceId: text("resource_id"),
  detail: text("detail"),
  ip: text("ip"),
  createdAt: text("created_at").notNull(),
});

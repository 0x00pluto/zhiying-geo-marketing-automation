import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { clients, tenants } from "./auth";

export const clientProfiles = sqliteTable("client_profiles", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id),
  clientId: text("client_id")
    .notNull()
    .references(() => clients.id),
  companyName: text("company_name").notNull(),
  industry: text("industry").notNull(),
  products: text("products"),
  usp: text("usp"),
  resources: text("resources"),
  targetRegion: text("target_region"),
  website: text("website"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const geoReports = sqliteTable("geo_reports", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  version: integer("version").notNull().default(1),
  status: text("status").notNull().default("pending"), // pending | processing | completed | failed
  visibilitySummary: text("visibility_summary"),
  competitorMentions: text("competitor_mentions"),
  sourceDistribution: text("source_distribution"),
  recommendations: text("recommendations"),
  jobId: text("job_id"),
  createdAt: text("created_at").notNull(),
  completedAt: text("completed_at"),
});

export const campaigns = sqliteTable("campaigns", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  reportId: text("report_id"),
  name: text("name").notNull(),
  direction: text("direction").notNull(),
  startDate: text("start_date"),
  endDate: text("end_date"),
  priority: text("priority").default("medium"),
  status: text("status").notNull().default("draft"), // draft | active | completed | archived
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const strategies = sqliteTable("strategies", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  campaignId: text("campaign_id").notNull(),
  version: integer("version").notNull().default(1),
  status: text("status").notNull().default("draft"), // draft | locked
  persona: text("persona"), // JSON
  scenarioMatrix: text("scenario_matrix"), // JSON
  lockedAt: text("locked_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const simulatedQuestions = sqliteTable("simulated_questions", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  strategyId: text("strategy_id").notNull(),
  scenario: text("scenario").notNull(),
  platform: text("platform").notNull(),
  question: text("question").notNull(),
  answerPoints: text("answer_points"),
  sourceTypes: text("source_types"), // JSON array
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const contents = sqliteTable("contents", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  clientId: text("client_id").notNull(),
  campaignId: text("campaign_id").notNull(),
  strategyId: text("strategy_id"),
  questionId: text("question_id"),
  type: text("type").notNull(), // qa | news
  title: text("title").notNull(),
  body: text("body").notNull(),
  keywords: text("keywords"),
  structureCheck: text("structure_check"), // JSON
  status: text("status").notNull().default("draft"), // draft | review | approved | exported
  version: integer("version").notNull().default(1),
  suggestedChannelIds: text("suggested_channel_ids"), // JSON: { id, source }[]
  exportedAt: text("exported_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const contentVersions = sqliteTable("content_versions", {
  id: text("id").primaryKey(),
  contentId: text("content_id").notNull(),
  version: integer("version").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdBy: text("created_by"),
  createdAt: text("created_at").notNull(),
});

export const mediaChannels = sqliteTable("media_channels", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  region: text("region"),
  formatGuide: text("format_guide"),
  isPreset: integer("is_preset", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at").notNull(),
});

export const tenantMediaChannels = sqliteTable("tenant_media_channels", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  region: text("region"),
  formatGuide: text("format_guide"),
  createdAt: text("created_at").notNull(),
});

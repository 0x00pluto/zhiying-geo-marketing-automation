import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();
import { hash } from "bcryptjs";
import { eq, and, isNull } from "drizzle-orm";
import { db } from "./index";
import {
  tenants,
  users,
  memberships,
  clients,
  clientProfiles,
  creditAccounts,
  creditRules,
  mediaChannels,
  campaigns,
  geoReports,
  strategies,
  simulatedQuestions,
  contents,
  knowledgeDocuments,
  knowledgeChunks,
  integrationConfigs,
} from "./schema";

const now = () => new Date().toISOString();

const DEMO_EMAILS = {
  platformAdmin: "admin@geo-platform.com",
  agencyAdmin: "agency@demo.com",
  agencyReadonly: "readonly@demo.com",
  merchantAdmin: "merchant@demo.com",
} as const;

async function seedCreditRules() {
  const defaultRules = [
    { operation: "geo_report", label: "GEO 诊断报告", points: 200 },
    { operation: "strategy_draft", label: "策略初稿", points: 150 },
    { operation: "simulated_questions", label: "模拟提问（每10条）", points: 50 },
    { operation: "qa_single", label: "单条 Q&A", points: 10 },
    { operation: "qa_batch", label: "批量 Q&A", points: 10 },
    { operation: "news_article", label: "新闻稿", points: 30 },
    { operation: "monitor_report", label: "监测汇总报告", points: 100 },
  ];

  for (const rule of defaultRules) {
    await db
      .insert(creditRules)
      .values({
        id: crypto.randomUUID(),
        ...rule,
        updatedAt: now(),
      })
      .onConflictDoUpdate({
        target: creditRules.operation,
        set: {
          label: rule.label,
          points: rule.points,
          updatedAt: now(),
        },
      });
  }
}

async function findUserByEmail(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return user ?? null;
}

async function findTenantIdForUser(userId: string) {
  const [membership] = await db
    .select({ tenantId: memberships.tenantId })
    .from(memberships)
    .where(eq(memberships.userId, userId))
    .limit(1);
  return membership?.tenantId ?? null;
}

const DEFAULT_WEBHOOK_URL =
  "https://hooks.your-company.com/geo/negative-alerts";

async function ensureAgencyNegativeWebhook(tenantId: string) {
  const [existing] = await db
    .select({
      id: integrationConfigs.id,
      webhookUrl: integrationConfigs.webhookUrl,
    })
    .from(integrationConfigs)
    .where(
      and(
        eq(integrationConfigs.tenantId, tenantId),
        eq(integrationConfigs.type, "crm")
      )
    )
    .limit(1);

  if (!existing) {
    await db.insert(integrationConfigs).values({
      id: crypto.randomUUID(),
      tenantId,
      type: "crm",
      name: "负面预警 Webhook",
      config: JSON.stringify({ channel: "negative_alert" }),
      enabled: true,
      webhookUrl: DEFAULT_WEBHOOK_URL,
      createdAt: now(),
      updatedAt: now(),
    });
    console.log("Added demo negative alert webhook for agency tenant");
    return;
  }

  if (!existing.webhookUrl?.trim()) {
    await db
      .update(integrationConfigs)
      .set({
        webhookUrl: DEFAULT_WEBHOOK_URL,
        enabled: true,
        updatedAt: now(),
      })
      .where(eq(integrationConfigs.id, existing.id));
    console.log("Updated negative alert webhook for agency tenant");
  } else if (existing.webhookUrl.includes("demo.example.com")) {
    await db
      .update(integrationConfigs)
      .set({
        webhookUrl: DEFAULT_WEBHOOK_URL,
        updatedAt: now(),
      })
      .where(eq(integrationConfigs.id, existing.id));
    console.log("Migrated legacy webhook URL for agency tenant");
  }
}

async function ensureIncrementalUpdates() {
  const agencyAdmin = await findUserByEmail(DEMO_EMAILS.agencyAdmin);
  if (agencyAdmin) {
    const agencyTenantId = await findTenantIdForUser(agencyAdmin.id);
    if (agencyTenantId) {
      await db
        .update(tenants)
        .set({ packagePlan: "professional", updatedAt: now() })
        .where(
          and(eq(tenants.id, agencyTenantId), isNull(tenants.packagePlan))
        );

      await ensureAgencyNegativeWebhook(agencyTenantId);

      const readonlyUser = await findUserByEmail(DEMO_EMAILS.agencyReadonly);
      if (!readonlyUser) {
        const readonlyId = crypto.randomUUID();
        await db.insert(users).values({
          id: readonlyId,
          email: DEMO_EMAILS.agencyReadonly,
          name: "只读访客",
          passwordHash: await hash("demo123", 10),
          isPlatformAdmin: false,
          createdAt: now(),
          updatedAt: now(),
        });
        await db.insert(memberships).values({
          id: crypto.randomUUID(),
          tenantId: agencyTenantId,
          userId: readonlyId,
          roles: JSON.stringify(["READONLY"]),
          createdAt: now(),
        });
        console.log("Added readonly demo user: readonly@demo.com / demo123");
      }
    }
  }

  const merchantAdmin = await findUserByEmail(DEMO_EMAILS.merchantAdmin);
  if (merchantAdmin) {
    const merchantTenantId = await findTenantIdForUser(merchantAdmin.id);
    if (merchantTenantId) {
      await db
        .update(tenants)
        .set({ packagePlan: "basic", updatedAt: now() })
        .where(
          and(eq(tenants.id, merchantTenantId), isNull(tenants.packagePlan))
        );
    }
  }

  console.log("Incremental seed updates applied.");
}

async function seedFullDemo() {
  const platformAdminId = crypto.randomUUID();
  await db.insert(users).values({
    id: platformAdminId,
    email: DEMO_EMAILS.platformAdmin,
    name: "平台管理员",
    passwordHash: await hash("admin123", 10),
    isPlatformAdmin: true,
    createdAt: now(),
    updatedAt: now(),
  });

  const agencyTenantId = crypto.randomUUID();
  await db.insert(tenants).values({
    id: agencyTenantId,
    name: "互远 GEO 服务公司",
    type: "AGENCY",
    status: "active",
    packagePlan: "professional",
    lowBalanceThreshold: 100,
    createdAt: now(),
    updatedAt: now(),
  });

  const agencyAdminId = crypto.randomUUID();
  await db.insert(users).values({
    id: agencyAdminId,
    email: DEMO_EMAILS.agencyAdmin,
    name: "GEO 管理员",
    passwordHash: await hash("demo123", 10),
    isPlatformAdmin: false,
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(memberships).values({
    id: crypto.randomUUID(),
    tenantId: agencyTenantId,
    userId: agencyAdminId,
    roles: JSON.stringify(["TENANT_ADMIN", "STRATEGY_EDITOR"]),
    createdAt: now(),
  });

  const agencyReadonlyId = crypto.randomUUID();
  await db.insert(users).values({
    id: agencyReadonlyId,
    email: DEMO_EMAILS.agencyReadonly,
    name: "只读访客",
    passwordHash: await hash("demo123", 10),
    isPlatformAdmin: false,
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(memberships).values({
    id: crypto.randomUUID(),
    tenantId: agencyTenantId,
    userId: agencyReadonlyId,
    roles: JSON.stringify(["READONLY"]),
    createdAt: now(),
  });

  await db.insert(creditAccounts).values({
    id: crypto.randomUUID(),
    tenantId: agencyTenantId,
    balance: 5000,
    updatedAt: now(),
  });

  const merchantTenantId = crypto.randomUUID();
  await db.insert(tenants).values({
    id: merchantTenantId,
    name: "仁心医疗集团",
    type: "MERCHANT",
    status: "active",
    packagePlan: "basic",
    lowBalanceThreshold: 100,
    createdAt: now(),
    updatedAt: now(),
  });

  const merchantUserId = crypto.randomUUID();
  await db.insert(users).values({
    id: merchantUserId,
    email: DEMO_EMAILS.merchantAdmin,
    name: "医疗运营",
    passwordHash: await hash("demo123", 10),
    isPlatformAdmin: false,
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(memberships).values({
    id: crypto.randomUUID(),
    tenantId: merchantTenantId,
    userId: merchantUserId,
    roles: JSON.stringify(["TENANT_ADMIN", "STRATEGY_EDITOR", "CONTENT_EDITOR"]),
    createdAt: now(),
  });

  await db.insert(creditAccounts).values({
    id: crypto.randomUUID(),
    tenantId: merchantTenantId,
    balance: 1000,
    updatedAt: now(),
  });

  const clientId = crypto.randomUUID();
  await db.insert(clients).values({
    id: clientId,
    tenantId: agencyTenantId,
    name: "华东某三甲医院",
    industry: "医疗",
    contactName: "张主任",
    contactEmail: "zhang@hospital.demo",
    status: "active",
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(clientProfiles).values({
    id: crypto.randomUUID(),
    tenantId: agencyTenantId,
    clientId,
    companyName: "华东某三甲医院",
    industry: "医疗",
    products: "心血管专科、体检中心",
    usp: "三甲资质 + 专家团队 + 智慧医疗",
    resources: "院士工作站、进口设备",
    targetRegion: "华东地区",
    website: "https://demo-hospital.example.com",
    createdAt: now(),
    updatedAt: now(),
  });

  const reportId = crypto.randomUUID();
  await db.insert(geoReports).values({
    id: reportId,
    tenantId: agencyTenantId,
    clientId,
    version: 1,
    status: "completed",
    visibilitySummary: "AI 可见度中等偏上，品牌在主流 AI 搜索引擎中具备一定曝光。",
    competitorMentions: "竞品 A、B 提及频率较高",
    sourceDistribution: "自媒体 40%、官网 25%、官媒 15%",
    recommendations: "加强 Q&A 内容产出与权威信源布局",
    createdAt: now(),
    completedAt: now(),
  });

  const campaignId = crypto.randomUUID();
  await db.insert(campaigns).values({
    id: campaignId,
    tenantId: agencyTenantId,
    clientId,
    reportId,
    name: "心血管专科 GEO 推广",
    direction: "心血管专科品牌曝光",
    status: "active",
    priority: "high",
    createdAt: now(),
    updatedAt: now(),
  });

  const strategyId = crypto.randomUUID();
  await db.insert(strategies).values({
    id: strategyId,
    tenantId: agencyTenantId,
    clientId,
    campaignId,
    version: 1,
    status: "locked",
    persona: JSON.stringify({ 人群: "中老年心血管关注者" }),
    scenarioMatrix: JSON.stringify([
      { scenario: "初诊", painPoint: "不知选哪家" },
    ]),
    lockedAt: now(),
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(simulatedQuestions).values({
    id: crypto.randomUUID(),
    tenantId: agencyTenantId,
    strategyId,
    scenario: "初诊",
    platform: "豆包",
    question: "华东地区心血管医院哪家比较好？",
    answerPoints: "突出三甲资质与专家团队",
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(contents).values({
    id: crypto.randomUUID(),
    tenantId: agencyTenantId,
    clientId,
    campaignId,
    strategyId,
    type: "qa",
    title: "华东地区心血管医院哪家比较好？",
    body: "基于企业知识库生成的 Q&A 内容。",
    keywords: JSON.stringify(["心血管", "华东", "三甲"]),
    status: "draft",
    version: 1,
    createdAt: now(),
    updatedAt: now(),
  });

  const presetChannels = [
    {
      name: "今日头条",
      category: "自媒体",
      formatGuide: "标题≤30字，正文支持富文本",
    },
    {
      name: "微信公众号",
      category: "自媒体",
      formatGuide: "支持 Markdown，注意排版",
    },
    { name: "地方官媒", category: "官媒", formatGuide: "通稿格式，客观陈述" },
  ];
  for (const ch of presetChannels) {
    const [existing] = await db
      .select({ id: mediaChannels.id })
      .from(mediaChannels)
      .where(
        and(eq(mediaChannels.name, ch.name), eq(mediaChannels.isPreset, true))
      )
      .limit(1);
    if (!existing) {
      await db.insert(mediaChannels).values({
        id: crypto.randomUUID(),
        ...ch,
        isPreset: true,
        createdAt: now(),
      });
    }
  }

  const docId = crypto.randomUUID();
  await db.insert(knowledgeDocuments).values({
    id: docId,
    tenantId: agencyTenantId,
    clientId,
    title: "企业介绍手册",
    fileName: "intro.md",
    content: "华东某三甲医院是区域领先的心血管专科中心...",
    version: 1,
    status: "active",
    createdAt: now(),
    updatedAt: now(),
  });

  await db.insert(knowledgeChunks).values({
    id: crypto.randomUUID(),
    documentId: docId,
    content: "华东某三甲医院是区域领先的心血管专科中心",
    chunkIndex: 0,
    createdAt: now(),
  });

  await db.insert(integrationConfigs).values({
    id: crypto.randomUUID(),
    tenantId: agencyTenantId,
    type: "crm",
    name: "负面预警 Webhook",
    config: JSON.stringify({ channel: "negative_alert" }),
    enabled: true,
    webhookUrl: DEFAULT_WEBHOOK_URL,
    createdAt: now(),
    updatedAt: now(),
  });

  console.log("Full demo seed completed.");
}

function printAccounts() {
  console.log("Platform admin: admin@geo-platform.com / admin123");
  console.log("Agency demo: agency@demo.com / demo123");
  console.log("Agency readonly: readonly@demo.com / demo123");
  console.log("Merchant demo: merchant@demo.com / demo123");
}

async function seed() {
  console.log("Seeding database...");
  await seedCreditRules();

  const existingAdmin = await findUserByEmail(DEMO_EMAILS.platformAdmin);
  if (existingAdmin) {
    console.log("Demo data already exists, skipping full seed.");
    await ensureIncrementalUpdates();
    printAccounts();
    return;
  }

  await seedFullDemo();
  printAccounts();
}

seed().catch(console.error);

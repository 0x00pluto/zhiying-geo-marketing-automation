"use server";

import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  strategies,
  simulatedQuestions,
  campaigns,
  clients,
  clientProfiles,
} from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission, isReadOnly } from "@/lib/rbac/permissions";
import { getAIProvider } from "@/lib/ai";
import type { GeoReportInput } from "@/lib/ai/types";
import {
  preDeduct,
  confirmDeduct,
  refundDeduct,
} from "@/lib/credits/service";

const now = () => new Date().toISOString();

async function getSessionContext() {
  const session = await requireTenantSession();
  if (isReadOnly(session.user.roles)) {
    throw new Error("只读账号无法执行此操作");
  }
  return session;
}

async function loadGeoInput(
  tenantId: string,
  clientId: string
): Promise<GeoReportInput> {
  const [client] = await db
    .select()
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.tenantId, tenantId)))
    .limit(1);
  if (!client) throw new Error("客户不存在");

  const [profile] = await db
    .select()
    .from(clientProfiles)
    .where(
      and(
        eq(clientProfiles.clientId, clientId),
        eq(clientProfiles.tenantId, tenantId)
      )
    )
    .limit(1);

  return {
    companyName: profile?.companyName ?? client.name,
    industry: profile?.industry ?? client.industry ?? "通用",
    products: profile?.products ?? undefined,
    usp: profile?.usp ?? undefined,
    targetRegion: profile?.targetRegion ?? undefined,
  };
}

export async function listStrategies() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "strategy.manage");

  const rows = await db
    .select({
      id: strategies.id,
      clientId: strategies.clientId,
      campaignId: strategies.campaignId,
      version: strategies.version,
      status: strategies.status,
      lockedAt: strategies.lockedAt,
      createdAt: strategies.createdAt,
      updatedAt: strategies.updatedAt,
      clientName: clients.name,
      campaignName: campaigns.name,
    })
    .from(strategies)
    .leftJoin(clients, eq(strategies.clientId, clients.id))
    .leftJoin(campaigns, eq(strategies.campaignId, campaigns.id))
    .where(eq(strategies.tenantId, session.user.tenantId))
    .orderBy(desc(strategies.updatedAt));

  return rows;
}

export async function listCampaignsForStrategy() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "strategy.manage");

  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      clientId: campaigns.clientId,
      clientName: clients.name,
      status: campaigns.status,
    })
    .from(campaigns)
    .leftJoin(clients, eq(campaigns.clientId, clients.id))
    .where(eq(campaigns.tenantId, session.user.tenantId))
    .orderBy(desc(campaigns.updatedAt));
}

export async function getStrategy(strategyId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "strategy.manage");

  const [strategy] = await db
    .select()
    .from(strategies)
    .where(
      and(
        eq(strategies.id, strategyId),
        eq(strategies.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!strategy) throw new Error("策略不存在");

  const questions = await db
    .select()
    .from(simulatedQuestions)
    .where(eq(simulatedQuestions.strategyId, strategyId))
    .orderBy(desc(simulatedQuestions.updatedAt));

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.id, strategy.campaignId))
    .limit(1);

  const [client] = await db
    .select()
    .from(clients)
    .where(eq(clients.id, strategy.clientId))
    .limit(1);

  return {
    strategy,
    questions,
    campaign,
    client,
    persona: strategy.persona ? JSON.parse(strategy.persona) : null,
    scenarioMatrix: strategy.scenarioMatrix
      ? JSON.parse(strategy.scenarioMatrix)
      : [],
  };
}

export async function createStrategy(campaignId: string) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "strategy.manage");

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(
      and(
        eq(campaigns.id, campaignId),
        eq(campaigns.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!campaign) throw new Error("营销目标不存在");

  const id = crypto.randomUUID();
  const ts = now();
  await db.insert(strategies).values({
    id,
    tenantId: session.user.tenantId,
    clientId: campaign.clientId,
    campaignId,
    version: 1,
    status: "draft",
    createdAt: ts,
    updatedAt: ts,
  });

  revalidatePath("/strategies");
  return { id };
}

export async function generateStrategyDraft(strategyId: string) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "strategy.manage");

  const [strategy] = await db
    .select()
    .from(strategies)
    .where(
      and(
        eq(strategies.id, strategyId),
        eq(strategies.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!strategy) throw new Error("策略不存在");
  if (strategy.status === "locked") throw new Error("策略已锁定，无法生成");

  const referenceId = `strategy-draft-${strategyId}-${Date.now()}`;
  await preDeduct(
    session.user.tenantId,
    "strategy_draft",
    session.user.id,
    referenceId
  );

  try {
    const input = await loadGeoInput(session.user.tenantId, strategy.clientId);
    const ai = getAIProvider();
    const draft = await ai.generateStrategyDraft(input);

    await db
      .update(strategies)
      .set({
        persona: JSON.stringify(draft.persona),
        scenarioMatrix: JSON.stringify(draft.scenarioMatrix),
        updatedAt: now(),
      })
      .where(eq(strategies.id, strategyId));

    await confirmDeduct(referenceId);
    revalidatePath(`/strategies/${strategyId}`);
    return { ok: true as const, persona: draft.persona, scenarioMatrix: draft.scenarioMatrix };
  } catch (e) {
    await refundDeduct(referenceId);
    throw e instanceof Error ? e : new Error("策略初稿生成失败");
  }
}

export async function generateQuestions(input: {
  strategyId: string;
  scenario: string;
  platform: string;
  count: number;
}) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "strategy.manage");

  const { strategyId, scenario, platform, count } = input;
  if (count < 1 || count > 50) throw new Error("生成数量需在 1–50 之间");

  const [strategy] = await db
    .select()
    .from(strategies)
    .where(
      and(
        eq(strategies.id, strategyId),
        eq(strategies.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!strategy) throw new Error("策略不存在");
  if (strategy.status === "locked") throw new Error("策略已锁定，无法生成");

  const batches = Math.max(1, Math.ceil(count / 10));
  const referenceId = `strategy-questions-${strategyId}-${Date.now()}`;
  await preDeduct(
    session.user.tenantId,
    "simulated_questions",
    session.user.id,
    referenceId,
    batches
  );

  try {
    const geoInput = await loadGeoInput(session.user.tenantId, strategy.clientId);
    const ai = getAIProvider();
    const result = await ai.generateQuestions({
      ...geoInput,
      scenario,
      platform,
      count,
    });

    const ts = now();
    for (const q of result.questions) {
      await db.insert(simulatedQuestions).values({
        id: crypto.randomUUID(),
        tenantId: session.user.tenantId,
        strategyId,
        scenario: q.scenario,
        platform: q.platform,
        question: q.question,
        answerPoints: q.answerPoints,
        createdAt: ts,
        updatedAt: ts,
      });
    }

    await confirmDeduct(referenceId);
    revalidatePath(`/strategies/${strategyId}`);
    return { ok: true as const, count: result.questions.length };
  } catch (e) {
    await refundDeduct(referenceId);
    throw e instanceof Error ? e : new Error("模拟提问生成失败");
  }
}

export async function updateQuestion(input: {
  id: string;
  question?: string;
  answerPoints?: string;
  scenario?: string;
  platform?: string;
}) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "strategy.manage");

  const [row] = await db
    .select()
    .from(simulatedQuestions)
    .where(
      and(
        eq(simulatedQuestions.id, input.id),
        eq(simulatedQuestions.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!row) throw new Error("提问不存在");

  const [strategy] = await db
    .select()
    .from(strategies)
    .where(eq(strategies.id, row.strategyId))
    .limit(1);
  if (strategy?.status === "locked") throw new Error("策略已锁定，无法编辑");

  await db
    .update(simulatedQuestions)
    .set({
      ...(input.question !== undefined ? { question: input.question } : {}),
      ...(input.answerPoints !== undefined
        ? { answerPoints: input.answerPoints }
        : {}),
      ...(input.scenario !== undefined ? { scenario: input.scenario } : {}),
      ...(input.platform !== undefined ? { platform: input.platform } : {}),
      updatedAt: now(),
    })
    .where(eq(simulatedQuestions.id, input.id));

  revalidatePath(`/strategies/${row.strategyId}`);
  return { ok: true as const };
}

export async function lockStrategy(strategyId: string) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "strategy.lock");

  const [strategy] = await db
    .select()
    .from(strategies)
    .where(
      and(
        eq(strategies.id, strategyId),
        eq(strategies.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!strategy) throw new Error("策略不存在");
  if (strategy.status === "locked") throw new Error("策略已锁定");

  const ts = now();
  await db
    .update(strategies)
    .set({
      status: "locked",
      lockedAt: ts,
      updatedAt: ts,
    })
    .where(eq(strategies.id, strategyId));

  revalidatePath("/strategies");
  revalidatePath(`/strategies/${strategyId}`);
  return { ok: true as const };
}

export async function copyStrategyAsNewVersion(strategyId: string) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "strategy.manage");

  const data = await getStrategy(strategyId);
  if (data.strategy.status !== "locked") {
    throw new Error("仅已锁定的策略可复制为新版本");
  }

  const newId = crypto.randomUUID();
  const ts = now();
  const nextVersion = data.strategy.version + 1;

  await db.insert(strategies).values({
    id: newId,
    tenantId: session.user.tenantId,
    clientId: data.strategy.clientId,
    campaignId: data.strategy.campaignId,
    version: nextVersion,
    status: "draft",
    persona: data.strategy.persona,
    scenarioMatrix: data.strategy.scenarioMatrix,
    lockedAt: null,
    createdAt: ts,
    updatedAt: ts,
  });

  for (const q of data.questions) {
    await db.insert(simulatedQuestions).values({
      id: crypto.randomUUID(),
      tenantId: session.user.tenantId,
      strategyId: newId,
      scenario: q.scenario,
      platform: q.platform,
      question: q.question,
      answerPoints: q.answerPoints,
      sourceTypes: q.sourceTypes,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  revalidatePath("/strategies");
  revalidatePath(`/strategies/${strategyId}`);
  revalidatePath(`/strategies/${newId}`);
  return { id: newId, version: nextVersion };
}

export async function exportStrategyMarkdown(strategyId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "strategy.manage");

  const data = await getStrategy(strategyId);
  const { strategy, questions, campaign, client, persona, scenarioMatrix } =
    data;

  const lines: string[] = [
    `# 发布策略：${campaign?.name ?? strategy.campaignId}`,
    "",
    `**客户：** ${client?.name ?? strategy.clientId}`,
    `**版本：** v${strategy.version}`,
    `**状态：** ${strategy.status === "locked" ? "已锁定" : "草稿"}`,
    strategy.lockedAt ? `**锁定时间：** ${strategy.lockedAt}` : "",
    "",
    "## 用户画像",
    "",
    persona
      ? "```json\n" + JSON.stringify(persona, null, 2) + "\n```"
      : "_尚未生成_",
    "",
    "## 场景矩阵",
    "",
    "| 场景 | 痛点 |",
    "|------|------|",
  ];

  if (Array.isArray(scenarioMatrix) && scenarioMatrix.length > 0) {
    for (const row of scenarioMatrix as Array<{
      scenario?: string;
      painPoint?: string;
    }>) {
      lines.push(
        `| ${row.scenario ?? ""} | ${row.painPoint ?? ""} |`
      );
    }
  } else {
    lines.push("| — | — |");
  }

  lines.push("", "## 模拟提问库", "");
  if (questions.length === 0) {
    lines.push("_暂无模拟提问_");
  } else {
    lines.push("| 场景 | 平台 | 提问 | 回答要点 |");
    lines.push("|------|------|------|----------|");
    for (const q of questions) {
      lines.push(
        `| ${q.scenario} | ${q.platform} | ${q.question.replace(/\|/g, "\\|")} | ${(q.answerPoints ?? "").replace(/\|/g, "\\|")} |`
      );
    }
  }

  lines.push("", "---", `*导出时间：${now()}*`);
  return lines.filter(Boolean).join("\n");
}

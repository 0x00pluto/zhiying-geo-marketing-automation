"use server";

import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  contents,
  contentVersions,
  simulatedQuestions,
  strategies,
  campaigns,
  clients,
  clientProfiles,
} from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission, requireNotReadOnly, requireViewAccess } from "@/lib/rbac/permissions";
import { getAIProvider } from "@/lib/ai";
import {
  preDeduct,
  confirmDeduct,
  refundDeduct,
} from "@/lib/credits/service";
import { createJob, processQABatchJob } from "@/lib/jobs/service";

const now = () => new Date().toISOString();

async function getSessionContext() {
  const session = await requireTenantSession();
  requireNotReadOnly(session.user.roles);
  return session;
}

async function loadIndustryContext(tenantId: string, clientId: string) {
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
  const [client] = await db
    .select()
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.tenantId, tenantId)))
    .limit(1);
  return {
    industry: profile?.industry ?? client?.industry ?? "通用",
    usp: profile?.usp ?? undefined,
  };
}

export async function listContents(filters?: {
  type?: string;
  status?: string;
}) {
  const session = await requireTenantSession();
  requireViewAccess(session.user.roles, "content.edit");

  const rows = await db
    .select({
      id: contents.id,
      type: contents.type,
      title: contents.title,
      status: contents.status,
      version: contents.version,
      clientId: contents.clientId,
      campaignId: contents.campaignId,
      strategyId: contents.strategyId,
      createdAt: contents.createdAt,
      updatedAt: contents.updatedAt,
      clientName: clients.name,
      campaignName: campaigns.name,
    })
    .from(contents)
    .leftJoin(clients, eq(contents.clientId, clients.id))
    .leftJoin(campaigns, eq(contents.campaignId, campaigns.id))
    .where(eq(contents.tenantId, session.user.tenantId))
    .orderBy(desc(contents.updatedAt));

  return rows.filter((row) => {
    if (filters?.type && filters.type !== "all" && row.type !== filters.type) {
      return false;
    }
    if (
      filters?.status &&
      filters.status !== "all" &&
      row.status !== filters.status
    ) {
      return false;
    }
    return true;
  });
}

export async function getContent(contentId: string) {
  const session = await requireTenantSession();
  requireViewAccess(session.user.roles, "content.edit");

  const [content] = await db
    .select()
    .from(contents)
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!content) throw new Error("内容不存在");

  const versions = await db
    .select()
    .from(contentVersions)
    .where(eq(contentVersions.contentId, contentId))
    .orderBy(desc(contentVersions.version));

  let structureCheck: Record<string, boolean> | null = null;
  if (content.structureCheck) {
    try {
      structureCheck = JSON.parse(content.structureCheck);
    } catch {
      structureCheck = null;
    }
  }

  let keywords: string[] = [];
  if (content.keywords) {
    try {
      keywords = JSON.parse(content.keywords);
    } catch {
      keywords = content.keywords.split(",").map((k) => k.trim());
    }
  }

  return { content, versions, structureCheck, keywords };
}

export async function generateQA(input: {
  mode: "single" | "batch";
  questionId?: string;
  questionIds?: string[];
  strategyId?: string;
  campaignId?: string;
}) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "content.generate");

  const questionIds =
    input.mode === "batch"
      ? (input.questionIds ?? [])
      : input.questionId
        ? [input.questionId]
        : [];
  if (questionIds.length === 0) throw new Error("请选择至少一条模拟提问");

  const questions = await db
    .select()
    .from(simulatedQuestions)
    .where(eq(simulatedQuestions.tenantId, session.user.tenantId));

  const selected = questions.filter((q) => questionIds.includes(q.id));
  if (selected.length === 0) throw new Error("未找到有效的模拟提问");

  const strategyId = input.strategyId ?? selected[0].strategyId;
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
  if (strategy.status !== "locked") {
    throw new Error("请先锁定发布策略后再生成内容");
  }

  const operation = input.mode === "batch" ? "qa_batch" : "qa_single";
  const referenceId = `content-qa-${strategyId}-${Date.now()}`;

  if (input.mode === "batch" && selected.length > 1) {
    await preDeduct(
      session.user.tenantId,
      operation,
      session.user.id,
      referenceId,
      selected.length
    );

    const { industry, usp } = await loadIndustryContext(
      session.user.tenantId,
      strategy.clientId
    );

    const jobId = await createJob(
      session.user.tenantId,
      "qa_batch",
      { strategyId, questionIds: selected.map((q) => q.id) },
      session.user.id
    );

    void processQABatchJob(jobId, referenceId, {
      tenantId: session.user.tenantId,
      operatorId: session.user.id,
      strategyId: strategy.id,
      clientId: strategy.clientId,
      campaignId: strategy.campaignId,
      industry,
      usp,
      questions: selected.map((q) => ({ id: q.id, question: q.question })),
    });

    revalidatePath("/contents");
    return { ok: true as const, jobId, contentIds: [] as string[] };
  }

  await preDeduct(
    session.user.tenantId,
    operation,
    session.user.id,
    referenceId,
    selected.length
  );

  const { industry, usp } = await loadIndustryContext(
    session.user.tenantId,
    strategy.clientId
  );
  const ai = getAIProvider();
  const createdIds: string[] = [];

  try {
    for (const q of selected) {
      const output = await ai.generateQA({
        question: q.question,
        usp,
        industry,
      });

      const id = crypto.randomUUID();
      const ts = now();
      await db.insert(contents).values({
        id,
        tenantId: session.user.tenantId,
        clientId: strategy.clientId,
        campaignId: strategy.campaignId,
        strategyId: strategy.id,
        questionId: q.id,
        type: "qa",
        title: output.title,
        body: output.body,
        keywords: JSON.stringify(output.keywords),
        structureCheck: JSON.stringify(output.structureCheck),
        status: "draft",
        version: 1,
        createdAt: ts,
        updatedAt: ts,
      });

      await db.insert(contentVersions).values({
        id: crypto.randomUUID(),
        contentId: id,
        version: 1,
        title: output.title,
        body: output.body,
        createdBy: session.user.id,
        createdAt: ts,
      });

      createdIds.push(id);
    }

    await confirmDeduct(referenceId);
    revalidatePath("/contents");
    return { ok: true as const, contentIds: createdIds };
  } catch (e) {
    await refundDeduct(referenceId);
    throw e instanceof Error ? e : new Error("Q&A 生成失败");
  }
}

export async function createNews(input: {
  campaignId: string;
  topic: string;
  strategyId?: string;
}) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "content.generate");

  const [campaign] = await db
    .select()
    .from(campaigns)
    .where(
      and(
        eq(campaigns.id, input.campaignId),
        eq(campaigns.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!campaign) throw new Error("营销目标不存在");

  const referenceId = `content-news-${input.campaignId}-${Date.now()}`;
  await preDeduct(
    session.user.tenantId,
    "news_article",
    session.user.id,
    referenceId
  );

  const { industry, usp } = await loadIndustryContext(
    session.user.tenantId,
    campaign.clientId
  );

  try {
    const ai = getAIProvider();
    const output = await ai.generateNews({
      topic: input.topic,
      usp,
      industry,
    });

    const id = crypto.randomUUID();
    const ts = now();
    await db.insert(contents).values({
      id,
      tenantId: session.user.tenantId,
      clientId: campaign.clientId,
      campaignId: campaign.id,
      strategyId: input.strategyId,
      type: "news",
      title: output.title,
      body: output.body,
      keywords: JSON.stringify(output.keywords),
      structureCheck: JSON.stringify(output.structureCheck),
      status: "draft",
      version: 1,
      createdAt: ts,
      updatedAt: ts,
    });

    await db.insert(contentVersions).values({
      id: crypto.randomUUID(),
      contentId: id,
      version: 1,
      title: output.title,
      body: output.body,
      createdBy: session.user.id,
      createdAt: ts,
    });

    await confirmDeduct(referenceId);
    revalidatePath("/contents");
    return { ok: true as const, contentId: id };
  } catch (e) {
    await refundDeduct(referenceId);
    throw e instanceof Error ? e : new Error("新闻稿生成失败");
  }
}

export async function updateContent(input: {
  id: string;
  title?: string;
  body?: string;
  status?: string;
  keywords?: string[];
  structureCheck?: Record<string, boolean>;
}) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "content.edit");

  const [content] = await db
    .select()
    .from(contents)
    .where(
      and(
        eq(contents.id, input.id),
        eq(contents.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!content) throw new Error("内容不存在");

  await db
    .update(contents)
    .set({
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.body !== undefined ? { body: input.body } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.keywords !== undefined
        ? { keywords: JSON.stringify(input.keywords) }
        : {}),
      ...(input.structureCheck !== undefined
        ? { structureCheck: JSON.stringify(input.structureCheck) }
        : {}),
      updatedAt: now(),
    })
    .where(eq(contents.id, input.id));

  revalidatePath("/contents");
  revalidatePath(`/contents/${input.id}`);
  return { ok: true as const };
}

export async function saveContentVersion(contentId: string) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "content.edit");

  const [content] = await db
    .select()
    .from(contents)
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    )
    .limit(1);
  if (!content) throw new Error("内容不存在");

  const newVersion = content.version + 1;
  const ts = now();

  await db.insert(contentVersions).values({
    id: crypto.randomUUID(),
    contentId,
    version: newVersion,
    title: content.title,
    body: content.body,
    createdBy: session.user.id,
    createdAt: ts,
  });

  await db
    .update(contents)
    .set({ version: newVersion, updatedAt: ts })
    .where(eq(contents.id, contentId));

  revalidatePath(`/contents/${contentId}`);
  return { ok: true as const, version: newVersion };
}

export async function listLockedStrategiesForContent() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "content.generate");

  const rows = await db
    .select({
      id: strategies.id,
      campaignName: campaigns.name,
      clientName: clients.name,
    })
    .from(strategies)
    .leftJoin(campaigns, eq(strategies.campaignId, campaigns.id))
    .leftJoin(clients, eq(strategies.clientId, clients.id))
    .where(
      and(
        eq(strategies.tenantId, session.user.tenantId),
        eq(strategies.status, "locked")
      )
    )
    .orderBy(desc(strategies.updatedAt));

  return rows.map((r) => ({
    id: r.id,
    label: `${r.campaignName ?? "策略"} · ${r.clientName ?? ""}`,
  }));
}

export async function listCampaignsForContent() {
  const session = await requireTenantSession();
  requireViewAccess(session.user.roles, "content.edit");

  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      clientId: campaigns.clientId,
    })
    .from(campaigns)
    .where(eq(campaigns.tenantId, session.user.tenantId))
    .orderBy(desc(campaigns.updatedAt));
}

export async function listQuestionsForStrategy(strategyId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "content.generate");

  return db
    .select()
    .from(simulatedQuestions)
    .where(
      and(
        eq(simulatedQuestions.strategyId, strategyId),
        eq(simulatedQuestions.tenantId, session.user.tenantId)
      )
    )
    .orderBy(desc(simulatedQuestions.createdAt));
}

export async function submitForReview(contentId: string) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "content.edit");

  await db
    .update(contents)
    .set({ status: "review", updatedAt: now() })
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    );

  revalidatePath(`/contents/${contentId}`);
  revalidatePath("/contents");
}

export async function approveContent(contentId: string, note?: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "content.generate");

  await db
    .update(contents)
    .set({ status: "approved", updatedAt: now() })
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    );

  void note;
  revalidatePath(`/contents/${contentId}`);
  revalidatePath("/contents");
}

export async function rejectContent(contentId: string, note?: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "content.generate");

  await db
    .update(contents)
    .set({ status: "draft", updatedAt: now() })
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    );

  void note;
  revalidatePath(`/contents/${contentId}`);
  revalidatePath("/contents");
}

export async function markAsExported(contentId: string) {
  const session = await getSessionContext();
  requirePermission(session.user.roles, "content.export");

  await db
    .update(contents)
    .set({
      status: "exported",
      exportedAt: now(),
      updatedAt: now(),
    })
    .where(
      and(
        eq(contents.id, contentId),
        eq(contents.tenantId, session.user.tenantId)
      )
    );

  revalidatePath(`/contents/${contentId}`);
  revalidatePath("/contents");
}

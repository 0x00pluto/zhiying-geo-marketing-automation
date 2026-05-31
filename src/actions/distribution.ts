"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  campaigns,
  clients,
  contents,
  knowledgeDocuments,
} from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

export async function batchGenerateDraftsFromKnowledge(input: {
  documentIds: string[];
  campaignId: string;
  count?: number;
}) {
  const session = await requireTenantSession();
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

  const docs = await db
    .select()
    .from(knowledgeDocuments)
    .where(
      and(
        eq(knowledgeDocuments.tenantId, session.user.tenantId)
      )
    );

  const selectedDocs = docs.filter((d) => input.documentIds.includes(d.id));
  if (selectedDocs.length === 0) throw new Error("请选择至少一个知识文档");

  const [client] = await db
    .select({ name: clients.name })
    .from(clients)
    .where(eq(clients.id, campaign.clientId))
    .limit(1);

  const count = input.count ?? Math.min(selectedDocs.length * 2, 6);
  const createdIds: string[] = [];
  const timestamp = now();

  await new Promise((r) => setTimeout(r, 1200));

  for (let i = 0; i < count; i++) {
    const doc = selectedDocs[i % selectedDocs.length];
    const contentId = crypto.randomUUID();
    const snippet = (doc.content ?? doc.title).slice(0, 200);

    await db.insert(contents).values({
      id: contentId,
      tenantId: session.user.tenantId,
      clientId: campaign.clientId,
      campaignId: campaign.id,
      type: "qa",
      title: `基于「${doc.title}」的 Q&A #${i + 1}`,
      body: `**直接答案：**${client?.name ?? "品牌"} 相关信息如下。\n\n**知识引用：**\n${snippet}...\n\n**正文：**\n本文基于知识库文档「${doc.title}」自动生成，请编辑后发布。`,
      keywords: JSON.stringify(["知识库", "GEO", doc.title]),
      status: "draft",
      version: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    createdIds.push(contentId);
  }

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "distribution.batch_generate",
    resource: "contents",
    resourceId: campaign.id,
    detail: `生成 ${createdIds.length} 篇草稿`,
  });

  revalidatePath("/contents");
  revalidatePath("/knowledge");
  return { contentIds: createdIds, count: createdIds.length };
}

export async function listCampaignsForDistribution() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "content.generate");

  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      clientId: campaigns.clientId,
      clientName: clients.name,
      status: campaigns.status,
    })
    .from(campaigns)
    .innerJoin(clients, eq(campaigns.clientId, clients.id))
    .where(
      and(
        eq(campaigns.tenantId, session.user.tenantId),
        eq(campaigns.status, "active")
      )
    );
}

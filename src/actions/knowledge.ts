"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  clients,
  knowledgeChunks,
  knowledgeDocuments,
} from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

function chunkText(text: string, chunkSize = 500): string[] {
  const chunks: string[] = [];
  const paragraphs = text.split(/\n\n+/);
  let current = "";

  for (const para of paragraphs) {
    if ((current + para).length > chunkSize && current) {
      chunks.push(current.trim());
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
  }
  if (current.trim()) chunks.push(current.trim());

  if (chunks.length === 0 && text.trim()) {
    for (let i = 0; i < text.length; i += chunkSize) {
      chunks.push(text.slice(i, i + chunkSize));
    }
  }

  return chunks.length > 0 ? chunks : [text.trim()];
}

export async function listDocuments(clientId?: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  const conditions = [eq(knowledgeDocuments.tenantId, session.user.tenantId)];
  if (clientId) {
    conditions.push(eq(knowledgeDocuments.clientId, clientId));
  }

  return db
    .select({
      id: knowledgeDocuments.id,
      title: knowledgeDocuments.title,
      fileName: knowledgeDocuments.fileName,
      clientId: knowledgeDocuments.clientId,
      clientName: clients.name,
      version: knowledgeDocuments.version,
      status: knowledgeDocuments.status,
      createdAt: knowledgeDocuments.createdAt,
      updatedAt: knowledgeDocuments.updatedAt,
    })
    .from(knowledgeDocuments)
    .leftJoin(clients, eq(knowledgeDocuments.clientId, clients.id))
    .where(and(...conditions))
    .orderBy(desc(knowledgeDocuments.updatedAt));
}

export async function getDocument(id: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  const [doc] = await db
    .select({
      id: knowledgeDocuments.id,
      title: knowledgeDocuments.title,
      content: knowledgeDocuments.content,
      clientId: knowledgeDocuments.clientId,
      clientName: clients.name,
      version: knowledgeDocuments.version,
      status: knowledgeDocuments.status,
      createdAt: knowledgeDocuments.createdAt,
    })
    .from(knowledgeDocuments)
    .leftJoin(clients, eq(knowledgeDocuments.clientId, clients.id))
    .where(
      and(
        eq(knowledgeDocuments.id, id),
        eq(knowledgeDocuments.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  return doc ?? null;
}

export async function listChunks(documentId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  const [doc] = await db
    .select({ id: knowledgeDocuments.id })
    .from(knowledgeDocuments)
    .where(
      and(
        eq(knowledgeDocuments.id, documentId),
        eq(knowledgeDocuments.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!doc) throw new Error("文档不存在");

  return db
    .select()
    .from(knowledgeChunks)
    .where(eq(knowledgeChunks.documentId, documentId))
    .orderBy(knowledgeChunks.chunkIndex);
}

export async function uploadDocument(input: {
  title: string;
  content: string;
  clientId?: string;
  fileName?: string;
}) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  const id = crypto.randomUUID();
  const timestamp = now();
  const content = input.content.trim();

  if (!input.title.trim() || !content) {
    throw new Error("标题和内容不能为空");
  }

  await db.insert(knowledgeDocuments).values({
    id,
    tenantId: session.user.tenantId,
    clientId: input.clientId ?? null,
    title: input.title.trim(),
    fileName: input.fileName ?? `${input.title.trim()}.txt`,
    content,
    version: 1,
    status: "active",
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  const chunks = chunkText(content);
  for (let i = 0; i < chunks.length; i++) {
    await db.insert(knowledgeChunks).values({
      id: crypto.randomUUID(),
      documentId: id,
      content: chunks[i],
      chunkIndex: i,
      createdAt: timestamp,
    });
  }

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "knowledge.upload",
    resource: "knowledge_document",
    resourceId: id,
    detail: `${input.title.trim()} (${chunks.length} 块)`,
  });

  revalidatePath("/knowledge");
  return { id, chunkCount: chunks.length };
}

export async function mockEvalMetrics() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  const docs = await db
    .select({ id: knowledgeDocuments.id })
    .from(knowledgeDocuments)
    .where(eq(knowledgeDocuments.tenantId, session.user.tenantId));

  const docCount = docs.length;
  const baseScore = Math.min(95, 60 + docCount * 5);

  return {
    overallScore: baseScore,
    metrics: [
      { name: "召回率", value: Math.min(98, baseScore + 3), target: 90 },
      { name: "准确率", value: Math.min(96, baseScore - 2), target: 85 },
      { name: "覆盖率", value: Math.min(92, baseScore - 5), target: 80 },
      { name: "时效性", value: Math.min(88, baseScore - 8), target: 75 },
    ],
    trend: [
      { week: "第1周", recall: 72, accuracy: 68 },
      { week: "第2周", recall: 78, accuracy: 74 },
      { week: "第3周", recall: 84, accuracy: 79 },
      { week: "第4周", recall: baseScore - 5, accuracy: baseScore - 8 },
    ],
    sampleQueries: [
      { query: "企业核心服务介绍", hit: true, score: 0.92 },
      { query: "产品价格与套餐", hit: docCount > 0, score: docCount > 0 ? 0.85 : 0.3 },
      { query: "售后服务政策", hit: docCount > 1, score: docCount > 1 ? 0.78 : 0.4 },
    ],
    evaluatedAt: now(),
  };
}

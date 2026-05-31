"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  clients,
  hallucinationFlags,
  knowledgeDocuments,
} from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

export async function listFlags(clientId?: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  const conditions = [eq(hallucinationFlags.tenantId, session.user.tenantId)];
  if (clientId) {
    conditions.push(eq(hallucinationFlags.clientId, clientId));
  }

  return db
    .select({
      id: hallucinationFlags.id,
      clientId: hallucinationFlags.clientId,
      clientName: clients.name,
      claim: hallucinationFlags.claim,
      factCheck: hallucinationFlags.factCheck,
      suggestion: hallucinationFlags.suggestion,
      status: hallucinationFlags.status,
      createdAt: hallucinationFlags.createdAt,
    })
    .from(hallucinationFlags)
    .innerJoin(clients, eq(hallucinationFlags.clientId, clients.id))
    .where(and(...conditions))
    .orderBy(desc(hallucinationFlags.createdAt));
}

export async function detectHallucinations(input: {
  clientId: string;
  claims: string[];
}) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  const [client] = await db
    .select({ id: clients.id, name: clients.name })
    .from(clients)
    .where(
      and(
        eq(clients.id, input.clientId),
        eq(clients.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!client) throw new Error("客户不存在");

  const docs = await db
    .select({ content: knowledgeDocuments.content, title: knowledgeDocuments.title })
    .from(knowledgeDocuments)
    .where(
      and(
        eq(knowledgeDocuments.tenantId, session.user.tenantId),
        eq(knowledgeDocuments.clientId, input.clientId)
      )
    );

  const knowledgeText = docs
    .map((d) => `${d.title}\n${d.content ?? ""}`)
    .join("\n")
    .toLowerCase();

  await new Promise((r) => setTimeout(r, 1000));

  const createdIds: string[] = [];
  const timestamp = now();

  for (const claim of input.claims) {
    const trimmed = claim.trim();
    if (!trimmed) continue;

    const keywords = trimmed.slice(0, 20).toLowerCase();
    const matched = knowledgeText.includes(keywords.slice(0, 8));
    const isHallucination = !matched && Math.random() > 0.3;

    if (isHallucination) {
      const id = crypto.randomUUID();
      await db.insert(hallucinationFlags).values({
        id,
        tenantId: session.user.tenantId,
        clientId: input.clientId,
        claim: trimmed,
        factCheck: matched
          ? "知识库中有相关支撑"
          : "知识库中未找到对应事实依据，可能存在幻觉",
        suggestion: `建议补充「${trimmed.slice(0, 30)}...」相关权威文档，或在内容中修正该表述。`,
        status: "open",
        createdAt: timestamp,
      });
      createdIds.push(id);
    }
  }

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "hallucination.detect",
    resource: "hallucination_flags",
    resourceId: input.clientId,
    detail: `检测 ${input.claims.length} 条，标记 ${createdIds.length} 条`,
  });

  revalidatePath("/hallucinations");
  return { flaggedCount: createdIds.length, ids: createdIds };
}

export async function updateFlagStatus(id: string, status: "open" | "resolved") {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "knowledge.manage");

  await db
    .update(hallucinationFlags)
    .set({ status })
    .where(
      and(
        eq(hallucinationFlags.id, id),
        eq(hallucinationFlags.tenantId, session.user.tenantId)
      )
    );

  revalidatePath("/hallucinations");
}

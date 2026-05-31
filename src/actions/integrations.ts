"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { integrationConfigs, syncLogs } from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

export type IntegrationType = "crm" | "website" | "knowledge_api";

export async function listIntegrations() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "integration.manage");

  return db
    .select()
    .from(integrationConfigs)
    .where(eq(integrationConfigs.tenantId, session.user.tenantId))
    .orderBy(desc(integrationConfigs.updatedAt));
}

export async function listSyncLogs(integrationId?: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "integration.manage");

  if (integrationId) {
    const [config] = await db
      .select({ id: integrationConfigs.id })
      .from(integrationConfigs)
      .where(
        and(
          eq(integrationConfigs.id, integrationId),
          eq(integrationConfigs.tenantId, session.user.tenantId)
        )
      )
      .limit(1);

    if (!config) throw new Error("集成配置不存在");

    return db
      .select()
      .from(syncLogs)
      .where(eq(syncLogs.integrationId, integrationId))
      .orderBy(desc(syncLogs.createdAt))
      .limit(50);
  }

  const configs = await db
    .select({ id: integrationConfigs.id })
    .from(integrationConfigs)
    .where(eq(integrationConfigs.tenantId, session.user.tenantId));

  const allLogs = [];
  for (const config of configs) {
    const logs = await db
      .select()
      .from(syncLogs)
      .where(eq(syncLogs.integrationId, config.id))
      .orderBy(desc(syncLogs.createdAt))
      .limit(10);
    allLogs.push(...logs);
  }

  return allLogs.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function saveIntegration(input: {
  id?: string;
  type: IntegrationType;
  name: string;
  config?: Record<string, string>;
  enabled?: boolean;
  webhookUrl?: string;
}) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "integration.manage");

  const timestamp = now();
  const configJson = input.config ? JSON.stringify(input.config) : null;

  if (input.id) {
    const [existing] = await db
      .select()
      .from(integrationConfigs)
      .where(
        and(
          eq(integrationConfigs.id, input.id),
          eq(integrationConfigs.tenantId, session.user.tenantId)
        )
      )
      .limit(1);

    if (!existing) throw new Error("集成配置不存在");

    await db
      .update(integrationConfigs)
      .set({
        name: input.name.trim(),
        config: configJson,
        enabled: input.enabled ?? existing.enabled,
        webhookUrl: input.webhookUrl ?? existing.webhookUrl,
        updatedAt: timestamp,
      })
      .where(eq(integrationConfigs.id, input.id));

    await logAudit({
      tenantId: session.user.tenantId,
      userId: session.user.id,
      action: "integration.update",
      resource: "integration_config",
      resourceId: input.id,
      detail: input.name,
    });

    revalidatePath("/integrations");
    revalidatePath("/settings");
    return { id: input.id };
  }

  const id = crypto.randomUUID();
  await db.insert(integrationConfigs).values({
    id,
    tenantId: session.user.tenantId,
    type: input.type,
    name: input.name.trim(),
    config: configJson,
    enabled: input.enabled ?? false,
    webhookUrl: input.webhookUrl ?? null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "integration.create",
    resource: "integration_config",
    resourceId: id,
    detail: input.name,
  });

  revalidatePath("/integrations");
  revalidatePath("/settings");
  return { id };
}

export async function mockSync(integrationId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "integration.manage");

  const [config] = await db
    .select()
    .from(integrationConfigs)
    .where(
      and(
        eq(integrationConfigs.id, integrationId),
        eq(integrationConfigs.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!config) throw new Error("集成配置不存在");

  await new Promise((r) => setTimeout(r, 1200));

  const success = Math.random() > 0.15;
  const timestamp = now();

  await db.insert(syncLogs).values({
    id: crypto.randomUUID(),
    integrationId,
    status: success ? "success" : "failed",
    message: success
      ? `同步完成：从 ${config.name} 拉取 ${Math.floor(Math.random() * 50 + 10)} 条记录`
      : "同步失败：连接超时，请检查 API 配置",
    createdAt: timestamp,
  });

  revalidatePath("/integrations");
  return { success };
}

export async function getNegativeAlertWebhook() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "integration.manage");

  const [config] = await db
    .select()
    .from(integrationConfigs)
    .where(
      and(
        eq(integrationConfigs.tenantId, session.user.tenantId),
        eq(integrationConfigs.type, "crm")
      )
    )
    .limit(1);

  return config?.webhookUrl ?? "";
}

export async function saveNegativeAlertWebhook(webhookUrl: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "integration.manage");

  const [existing] = await db
    .select()
    .from(integrationConfigs)
    .where(
      and(
        eq(integrationConfigs.tenantId, session.user.tenantId),
        eq(integrationConfigs.type, "crm")
      )
    )
    .limit(1);

  const timestamp = now();

  if (existing) {
    await db
      .update(integrationConfigs)
      .set({ webhookUrl: webhookUrl.trim() || null, updatedAt: timestamp })
      .where(eq(integrationConfigs.id, existing.id));
  } else {
    await db.insert(integrationConfigs).values({
      id: crypto.randomUUID(),
      tenantId: session.user.tenantId,
      type: "crm",
      name: "负面预警 Webhook",
      enabled: !!webhookUrl.trim(),
      webhookUrl: webhookUrl.trim() || null,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  revalidatePath("/settings");
  revalidatePath("/integrations");
}

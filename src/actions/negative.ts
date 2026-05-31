"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  clients,
  negativeEvents,
} from "@/db/schema";
import {
  requireTenantSession,
  requireWritableTenantSession,
} from "@/lib/auth/session";
import { requireAnyPermission, requirePermission } from "@/lib/rbac/permissions";
import { dispatchNegativeAlert } from "@/lib/alerts/negative-alert";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

export async function listNegativeEvents(severity?: string) {
  const session = await requireTenantSession();
  requireAnyPermission(session.user.roles, [
    "negative.manage",
    "negative.view",
  ]);

  const conditions = [eq(negativeEvents.tenantId, session.user.tenantId)];
  if (severity && severity !== "all") {
    conditions.push(eq(negativeEvents.severity, severity));
  }

  return db
    .select({
      id: negativeEvents.id,
      clientId: negativeEvents.clientId,
      clientName: clients.name,
      monitorRecordId: negativeEvents.monitorRecordId,
      summary: negativeEvents.summary,
      severity: negativeEvents.severity,
      status: negativeEvents.status,
      source: negativeEvents.source,
      createdAt: negativeEvents.createdAt,
      updatedAt: negativeEvents.updatedAt,
    })
    .from(negativeEvents)
    .innerJoin(clients, eq(negativeEvents.clientId, clients.id))
    .where(and(...conditions))
    .orderBy(desc(negativeEvents.createdAt));
}

export async function updateNegativeStatus(
  id: string,
  status: "new" | "notified" | "archived"
) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "negative.manage");

  const [event] = await db
    .select()
    .from(negativeEvents)
    .where(
      and(
        eq(negativeEvents.id, id),
        eq(negativeEvents.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!event) throw new Error("负面事件不存在");

  await db
    .update(negativeEvents)
    .set({ status, updatedAt: now() })
    .where(eq(negativeEvents.id, id));

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "negative.status.update",
    resource: "negative_event",
    resourceId: id,
    detail: status,
  });

  revalidatePath("/negative-events");
}

export async function createStandaloneNegative(input: {
  clientId: string;
  summary: string;
  severity: "low" | "medium" | "high";
}) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "negative.manage");

  const [client] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(
      and(
        eq(clients.id, input.clientId),
        eq(clients.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!client) throw new Error("客户不存在");

  const id = crypto.randomUUID();
  const timestamp = now();

  await db.insert(negativeEvents).values({
    id,
    tenantId: session.user.tenantId,
    clientId: input.clientId,
    summary: input.summary.trim(),
    severity: input.severity,
    status: "new",
    source: "manual",
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  await dispatchNegativeAlert({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    eventId: id,
    summary: input.summary.trim(),
    severity: input.severity,
  });

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "negative.create",
    resource: "negative_event",
    resourceId: id,
    detail: `${input.severity}: ${input.summary.trim()}`,
  });

  revalidatePath("/negative-events");
  return { id };
}

"use server";

import { and, desc, eq, like, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";

export async function listAuditLogs(filters?: {
  action?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
}) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "audit.view");

  const conditions = [eq(auditLogs.tenantId, session.user.tenantId)];

  if (filters?.action) {
    conditions.push(like(auditLogs.action, `%${filters.action}%`));
  }
  if (filters?.userId) {
    conditions.push(eq(auditLogs.userId, filters.userId));
  }
  if (filters?.startDate) {
    conditions.push(gte(auditLogs.createdAt, filters.startDate));
  }
  if (filters?.endDate) {
    conditions.push(lte(auditLogs.createdAt, filters.endDate));
  }

  return db
    .select({
      id: auditLogs.id,
      userId: auditLogs.userId,
      userName: users.name,
      action: auditLogs.action,
      resource: auditLogs.resource,
      resourceId: auditLogs.resourceId,
      detail: auditLogs.detail,
      ip: auditLogs.ip,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.userId, users.id))
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(200);
}

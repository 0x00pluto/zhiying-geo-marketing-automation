import { db } from "@/db";
import { auditLogs } from "@/db/schema";

const now = () => new Date().toISOString();

export type AuditLogInput = {
  tenantId?: string;
  userId?: string;
  action: string;
  resource?: string;
  resourceId?: string;
  detail?: string;
  ip?: string;
};

export async function logAudit(input: AuditLogInput) {
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    tenantId: input.tenantId ?? null,
    userId: input.userId ?? null,
    action: input.action,
    resource: input.resource ?? null,
    resourceId: input.resourceId ?? null,
    detail: input.detail ?? null,
    ip: input.ip ?? null,
    createdAt: now(),
  });
}

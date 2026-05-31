import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { memberships, tenants, users } from "@/db/schema";
import { notifications } from "@/db/schema";
import { ROLES, parseRoles } from "@/lib/rbac/permissions";

export async function maybeNotifyLowBalance(
  tenantId: string,
  balanceAfter: number
) {
  const [tenant] = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);
  if (!tenant) return;

  const threshold = tenant.lowBalanceThreshold ?? 100;
  if (balanceAfter >= threshold) return;

  const members = await db
    .select({
      userId: memberships.userId,
      roles: memberships.roles,
    })
    .from(memberships)
    .where(eq(memberships.tenantId, tenantId));

  const adminIds = members
    .filter((m) => parseRoles(m.roles).includes(ROLES.TENANT_ADMIN))
    .map((m) => m.userId);

  if (adminIds.length === 0) return;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const existing = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.tenantId, tenantId),
        eq(notifications.type, "low_balance")
      )
    )
    .limit(1);

  if (existing.length > 0) {
    const [recent] = await db
      .select({ createdAt: notifications.createdAt })
      .from(notifications)
      .where(
        and(
          eq(notifications.tenantId, tenantId),
          eq(notifications.type, "low_balance")
        )
      )
      .limit(1);
    if (recent && recent.createdAt >= since) return;
  }

  const timestamp = new Date().toISOString();
  for (const userId of adminIds) {
    await db.insert(notifications).values({
      id: crypto.randomUUID(),
      tenantId,
      userId,
      title: "积分余额不足预警",
      body: `当前余额 ${balanceAfter} 点，已低于预警线 ${threshold} 点。请联系平台续费，避免 AI 生成与报告任务中断。`,
      type: "low_balance",
      read: false,
      createdAt: timestamp,
    });
  }

  void users;
}

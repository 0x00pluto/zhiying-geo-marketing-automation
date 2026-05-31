import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { memberships, notifications } from "@/db/schema";
import { ROLES } from "@/lib/rbac/permissions";

const now = () => new Date().toISOString();

export async function notifyTenantAdmins(
  tenantId: string,
  title: string,
  body: string,
  type: string
) {
  const members = await db
    .select({ userId: memberships.userId, roles: memberships.roles })
    .from(memberships)
    .where(eq(memberships.tenantId, tenantId));

  const adminUserIds = members
    .filter((m) => {
      try {
        const roles = JSON.parse(m.roles) as string[];
        return roles.includes(ROLES.TENANT_ADMIN);
      } catch {
        return false;
      }
    })
    .map((m) => m.userId);

  const timestamp = now();
  for (const userId of adminUserIds) {
    await db.insert(notifications).values({
      id: crypto.randomUUID(),
      tenantId,
      userId,
      title,
      body,
      type,
      read: false,
      createdAt: timestamp,
    });
  }
}

export async function listUserNotifications(userId: string, tenantId: string) {
  return db
    .select()
    .from(notifications)
    .where(
      and(eq(notifications.userId, userId), eq(notifications.tenantId, tenantId))
    )
    .orderBy(desc(notifications.createdAt))
    .limit(50);
}

export async function getUnreadNotificationCount(
  userId: string,
  tenantId: string
) {
  const rows = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.tenantId, tenantId),
        eq(notifications.read, false)
      )
    );
  return rows.length;
}

export async function markNotificationRead(
  id: string,
  userId: string,
  tenantId: string
) {
  await db
    .update(notifications)
    .set({ read: true })
    .where(
      and(
        eq(notifications.id, id),
        eq(notifications.userId, userId),
        eq(notifications.tenantId, tenantId)
      )
    );
}

export async function markAllNotificationsRead(userId: string, tenantId: string) {
  await db
    .update(notifications)
    .set({ read: true })
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.tenantId, tenantId),
        eq(notifications.read, false)
      )
    );
}

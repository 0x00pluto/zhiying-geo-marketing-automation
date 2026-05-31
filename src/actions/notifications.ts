"use server";

import { revalidatePath } from "next/cache";
import { requireTenantSession } from "@/lib/auth/session";
import {
  getUnreadNotificationCount,
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications/service";

export async function fetchNotifications() {
  const session = await requireTenantSession();
  const items = await listUserNotifications(
    session.user.id,
    session.user.tenantId
  );
  const unreadCount = await getUnreadNotificationCount(
    session.user.id,
    session.user.tenantId
  );
  return { items, unreadCount };
}

export async function markNotificationAsRead(id: string) {
  const session = await requireTenantSession();
  await markNotificationRead(id, session.user.id, session.user.tenantId);
  revalidatePath("/");
  return { ok: true as const };
}

export async function markAllNotificationsAsRead() {
  const session = await requireTenantSession();
  await markAllNotificationsRead(session.user.id, session.user.tenantId);
  revalidatePath("/");
  return { ok: true as const };
}

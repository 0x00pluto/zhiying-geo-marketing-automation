import { auth } from "@/lib/auth/config";
import { redirect } from "next/navigation";
import type { RoleCode } from "@/lib/rbac/permissions";
import { requireNotReadOnly } from "@/lib/rbac/permissions";

export async function verifySession() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session;
}

export async function getOptionalSession() {
  return auth();
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  tenantId?: string;
  roles: RoleCode[];
  isPlatformAdmin: boolean;
};

export async function requireTenantSession() {
  const session = await verifySession();
  if (session.user.isPlatformAdmin && !session.user.tenantId) {
    redirect("/admin/tenants");
  }
  if (!session.user.tenantId) {
    redirect("/login");
  }
  return session as typeof session & {
    user: SessionUser & { tenantId: string };
  };
}

export async function requireWritableTenantSession() {
  const session = await requireTenantSession();
  requireNotReadOnly(session.user.roles);
  return session;
}

export async function requirePlatformSession() {
  const session = await verifySession();
  if (!session.user.isPlatformAdmin) {
    redirect("/");
  }
  return session;
}

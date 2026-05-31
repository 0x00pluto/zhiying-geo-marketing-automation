"use server";

import { eq, desc, and } from "drizzle-orm";
import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  users,
  memberships,
  invitations,
  tenants,
} from "@/db/schema";
import { requireTenantSession, requireWritableTenantSession } from "@/lib/auth/session";
import { requirePermission, type RoleCode } from "@/lib/rbac/permissions";
import { sendInviteEmail } from "@/lib/email/send-invite";

export type MemberRow = {
  id: string;
  userId: string;
  name: string;
  email: string;
  roles: RoleCode[];
  createdAt: string;
};

export type InvitationRow = {
  id: string;
  email: string;
  roles: RoleCode[];
  status: string;
  expiresAt: string;
  createdAt: string;
  token: string;
};

export async function listMembers(): Promise<MemberRow[]> {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "member.manage");

  const rows = await db
    .select({
      id: memberships.id,
      userId: memberships.userId,
      roles: memberships.roles,
      createdAt: memberships.createdAt,
      name: users.name,
      email: users.email,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(eq(memberships.tenantId, session.user.tenantId));

  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    name: row.name,
    email: row.email,
    roles: JSON.parse(row.roles) as RoleCode[],
    createdAt: row.createdAt,
  }));
}

export async function listInvitations(): Promise<InvitationRow[]> {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "member.manage");

  const rows = await db
    .select()
    .from(invitations)
    .where(eq(invitations.tenantId, session.user.tenantId))
    .orderBy(desc(invitations.createdAt));

  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    roles: JSON.parse(row.roles) as RoleCode[],
    status: row.status,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
    token: row.token,
  }));
}

export async function createInvitation(data: {
  email: string;
  roles: RoleCode[];
}) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "member.manage");

  const email = data.email.trim().toLowerCase();
  if (!email) throw new Error("邮箱不能为空");
  if (!data.roles.length) throw new Error("请至少选择一个角色");

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existingUser) {
    const [existingMembership] = await db
      .select()
      .from(memberships)
      .where(
        and(
          eq(memberships.userId, existingUser.id),
          eq(memberships.tenantId, session.user.tenantId)
        )
      )
      .limit(1);
    if (existingMembership) {
      throw new Error("该用户已是本租户成员");
    }
  }

  const token = crypto.randomUUID().replace(/-/g, "");
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await db.insert(invitations).values({
    id: crypto.randomUUID(),
    tenantId: session.user.tenantId,
    email,
    roles: JSON.stringify(data.roles),
    token,
    status: "pending",
    expiresAt: expiresAt.toISOString(),
    createdAt: new Date().toISOString(),
  });

  const [tenant] = await db
    .select({ name: tenants.name })
    .from(tenants)
    .where(eq(tenants.id, session.user.tenantId))
    .limit(1);

  const invitePath = `/invite/${token}`;
  const rolesLabel = data.roles.join(", ");

  await sendInviteEmail({
    to: email,
    tenantName: tenant?.name ?? "租户",
    inviteUrl: invitePath,
    rolesLabel,
  });

  revalidatePath("/settings");
  return { token, inviteUrl: invitePath, emailSent: true };
}

export async function acceptInvitation(data: {
  token: string;
  name: string;
  password: string;
}) {
  const [invitation] = await db
    .select()
    .from(invitations)
    .where(eq(invitations.token, data.token))
    .limit(1);

  if (!invitation) throw new Error("邀请链接无效");
  if (invitation.status !== "pending") throw new Error("邀请已使用或已失效");
  if (new Date(invitation.expiresAt) < new Date()) {
    throw new Error("邀请已过期");
  }

  const name = data.name.trim();
  if (!name) throw new Error("姓名不能为空");
  if (data.password.length < 6) throw new Error("密码至少 6 位");

  let userId: string;
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, invitation.email))
    .limit(1);

  if (existingUser) {
    userId = existingUser.id;
  } else {
    userId = crypto.randomUUID();
    await db.insert(users).values({
      id: userId,
      email: invitation.email,
      name,
      passwordHash: await hash(data.password, 10),
      isPlatformAdmin: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  await db.insert(memberships).values({
    id: crypto.randomUUID(),
    tenantId: invitation.tenantId,
    userId,
    roles: invitation.roles,
    createdAt: new Date().toISOString(),
  });

  await db
    .update(invitations)
    .set({ status: "accepted" })
    .where(eq(invitations.id, invitation.id));

  return { email: invitation.email };
}

export async function getInvitationByToken(token: string) {
  const [invitation] = await db
    .select()
    .from(invitations)
    .where(eq(invitations.token, token))
    .limit(1);

  if (!invitation) return null;
  if (invitation.status !== "pending") return null;
  if (new Date(invitation.expiresAt) < new Date()) return null;

  return {
    email: invitation.email,
    roles: JSON.parse(invitation.roles) as RoleCode[],
    expiresAt: invitation.expiresAt,
  };
}

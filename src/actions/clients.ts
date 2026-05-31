"use server";

import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { db } from "@/db";
import { clients, clientProfiles, clientAttachments } from "@/db/schema";
import { requireTenantSession, requireWritableTenantSession } from "@/lib/auth/session";
import { can, requirePermission } from "@/lib/rbac/permissions";

const now = () => new Date().toISOString();

export type CreateClientInput = {
  name: string;
  industry?: string;
  contactName?: string;
  contactEmail?: string;
  companyName: string;
  products?: string;
  usp?: string;
  resources?: string;
  targetRegion?: string;
  website?: string;
};

export type UpdateClientProfileInput = {
  clientId: string;
  name: string;
  industry?: string;
  contactName?: string;
  contactEmail?: string;
  companyName: string;
  products?: string;
  usp?: string;
  resources?: string;
  targetRegion?: string;
  website?: string;
};

export type ClientListItem = {
  id: string;
  name: string;
  industry: string | null;
  contactName: string | null;
  contactEmail: string | null;
  status: string;
  companyName: string | null;
  createdAt: string;
};

export async function listClients(): Promise<ClientListItem[]> {
  const session = await requireTenantSession();
  if (
    !can(session.user.roles, "client.manage") &&
    !can(session.user.roles, "report.view")
  ) {
    throw new Error("权限不足");
  }

  return db
    .select({
      id: clients.id,
      name: clients.name,
      industry: clients.industry,
      contactName: clients.contactName,
      contactEmail: clients.contactEmail,
      status: clients.status,
      companyName: clientProfiles.companyName,
      createdAt: clients.createdAt,
    })
    .from(clients)
    .leftJoin(clientProfiles, eq(clients.id, clientProfiles.clientId))
    .where(eq(clients.tenantId, session.user.tenantId))
    .orderBy(desc(clients.createdAt));
}

export async function createClient(
  input: CreateClientInput
): Promise<{ id: string }> {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "client.manage");

  const clientId = crypto.randomUUID();
  const timestamp = now();
  const industry = input.industry?.trim() || "待补充";

  await db.insert(clients).values({
    id: clientId,
    tenantId: session.user.tenantId,
    name: input.name.trim(),
    industry,
    contactName: input.contactName?.trim() || null,
    contactEmail: input.contactEmail?.trim() || null,
    status: "active",
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  await db.insert(clientProfiles).values({
    id: crypto.randomUUID(),
    tenantId: session.user.tenantId,
    clientId,
    companyName: input.companyName.trim(),
    industry,
    products: input.products?.trim() || null,
    usp: input.usp?.trim() || null,
    resources: input.resources?.trim() || null,
    targetRegion: input.targetRegion?.trim() || null,
    website: input.website?.trim() || null,
    createdAt: timestamp,
    updatedAt: timestamp,
  });

  revalidatePath("/");
  revalidatePath("/clients");

  return { id: clientId };
}

export async function updateClientProfile(
  input: UpdateClientProfileInput
): Promise<void> {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "client.manage");

  const [existing] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(
      and(
        eq(clients.id, input.clientId),
        eq(clients.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!existing) {
    throw new Error("客户不存在");
  }

  const timestamp = now();
  const industry = input.industry?.trim() || "待补充";

  await db
    .update(clients)
    .set({
      name: input.name.trim(),
      industry,
      contactName: input.contactName?.trim() || null,
      contactEmail: input.contactEmail?.trim() || null,
      updatedAt: timestamp,
    })
    .where(eq(clients.id, input.clientId));

  const [profile] = await db
    .select({ id: clientProfiles.id })
    .from(clientProfiles)
    .where(
      and(
        eq(clientProfiles.clientId, input.clientId),
        eq(clientProfiles.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  const profileData = {
    companyName: input.companyName.trim(),
    industry,
    products: input.products?.trim() || null,
    usp: input.usp?.trim() || null,
    resources: input.resources?.trim() || null,
    targetRegion: input.targetRegion?.trim() || null,
    website: input.website?.trim() || null,
    updatedAt: timestamp,
  };

  if (profile) {
    await db
      .update(clientProfiles)
      .set(profileData)
      .where(eq(clientProfiles.id, profile.id));
  } else {
    await db.insert(clientProfiles).values({
      id: crypto.randomUUID(),
      tenantId: session.user.tenantId,
      clientId: input.clientId,
      ...profileData,
      createdAt: timestamp,
    });
  }

  revalidatePath("/clients");
  revalidatePath(`/clients/${input.clientId}`);
}

const ALLOWED_ATTACHMENT_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export async function listClientAttachments(clientId: string) {
  const session = await requireTenantSession();
  if (
    !can(session.user.roles, "client.manage") &&
    !can(session.user.roles, "report.view")
  ) {
    throw new Error("权限不足");
  }

  return db
    .select()
    .from(clientAttachments)
    .where(
      and(
        eq(clientAttachments.clientId, clientId),
        eq(clientAttachments.tenantId, session.user.tenantId)
      )
    )
    .orderBy(desc(clientAttachments.createdAt));
}

export async function uploadClientAttachment(
  clientId: string,
  formData: FormData
) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "client.manage");

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("请选择要上传的文件");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("文件大小不能超过 10MB");
  }
  if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
    throw new Error("仅支持 PDF、Word、PNG、JPG、WebP 格式");
  }

  const [client] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(
      and(eq(clients.id, clientId), eq(clients.tenantId, session.user.tenantId))
    )
    .limit(1);
  if (!client) throw new Error("客户不存在");

  const attachmentId = crypto.randomUUID();
  const ext = path.extname(file.name) || ".bin";
  const dir = path.join(
    process.cwd(),
    "data",
    "uploads",
    session.user.tenantId,
    clientId
  );
  await mkdir(dir, { recursive: true });
  const storageName = `${attachmentId}${ext}`;
  const storagePath = path.join(dir, storageName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(storagePath, buffer);

  const timestamp = now();
  await db.insert(clientAttachments).values({
    id: attachmentId,
    tenantId: session.user.tenantId,
    clientId,
    fileName: file.name,
    mimeType: file.type,
    size: file.size,
    storagePath: path.relative(process.cwd(), storagePath),
    uploadedBy: session.user.id,
    createdAt: timestamp,
  });

  revalidatePath(`/clients/${clientId}`);
  return { id: attachmentId };
}

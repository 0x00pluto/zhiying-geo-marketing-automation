"use server";

import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { campaigns, clients, geoReports, contents } from "@/db/schema";
import { requireTenantSession, requireWritableTenantSession } from "@/lib/auth/session";

export type CampaignStatus = "draft" | "active" | "completed" | "archived";

export async function createCampaign(data: {
  clientId: string;
  reportId?: string;
  name: string;
  direction: string;
  startDate?: string;
  endDate?: string;
  priority?: string;
}) {
  const session = await requireWritableTenantSession();
  const tenantId = session.user.tenantId;

  const [client] = await db
    .select({ id: clients.id })
    .from(clients)
    .where(and(eq(clients.id, data.clientId), eq(clients.tenantId, tenantId)))
    .limit(1);

  if (!client) {
    throw new Error("客户不存在");
  }

  if (data.reportId) {
    const [report] = await db
      .select({ id: geoReports.id })
      .from(geoReports)
      .where(
        and(
          eq(geoReports.id, data.reportId),
          eq(geoReports.clientId, data.clientId),
          eq(geoReports.tenantId, tenantId)
        )
      )
      .limit(1);

    if (!report) {
      throw new Error("关联报告不存在");
    }
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await db.insert(campaigns).values({
    id,
    tenantId,
    clientId: data.clientId,
    reportId: data.reportId,
    name: data.name,
    direction: data.direction,
    startDate: data.startDate,
    endDate: data.endDate,
    priority: data.priority ?? "medium",
    status: "draft",
    createdAt: now,
    updatedAt: now,
  });

  revalidatePath("/campaigns");
  revalidatePath(`/campaigns/${id}`);

  return { id };
}

export async function updateCampaignStatus(id: string, status: CampaignStatus) {
  const session = await requireWritableTenantSession();
  const tenantId = session.user.tenantId;

  const [existing] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.tenantId, tenantId)))
    .limit(1);

  if (!existing) {
    throw new Error("营销目标不存在");
  }

  await db
    .update(campaigns)
    .set({ status, updatedAt: new Date().toISOString() })
    .where(eq(campaigns.id, id));

  revalidatePath("/campaigns");
  revalidatePath(`/campaigns/${id}`);
}

export async function listCampaigns(options?: {
  clientId?: string;
  includeArchived?: boolean;
}) {
  const session = await requireTenantSession();
  const tenantId = session.user.tenantId;
  const includeArchived = options?.includeArchived ?? false;

  const conditions = [eq(campaigns.tenantId, tenantId)];
  if (options?.clientId) {
    conditions.push(eq(campaigns.clientId, options.clientId));
  }
  if (!includeArchived) {
    conditions.push(sql`${campaigns.status} != 'archived'`);
  }

  return db
    .select({
      id: campaigns.id,
      clientId: campaigns.clientId,
      clientName: clients.name,
      reportId: campaigns.reportId,
      name: campaigns.name,
      direction: campaigns.direction,
      startDate: campaigns.startDate,
      endDate: campaigns.endDate,
      priority: campaigns.priority,
      status: campaigns.status,
      createdAt: campaigns.createdAt,
      updatedAt: campaigns.updatedAt,
      qaCount: sql<number>`sum(case when ${contents.type} = 'qa' then 1 else 0 end)`.mapWith(Number),
      newsCount: sql<number>`sum(case when ${contents.type} = 'news' then 1 else 0 end)`.mapWith(Number),
    })
    .from(campaigns)
    .innerJoin(clients, eq(campaigns.clientId, clients.id))
    .leftJoin(contents, eq(contents.campaignId, campaigns.id))
    .where(and(...conditions))
    .groupBy(campaigns.id)
    .orderBy(desc(campaigns.updatedAt));
}

export async function archiveCampaign(id: string) {
  await updateCampaignStatus(id, "archived");
}

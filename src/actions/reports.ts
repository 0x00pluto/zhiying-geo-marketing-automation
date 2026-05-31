"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { clients, clientProfiles, geoReports } from "@/db/schema";
import { requireTenantSession, requireWritableTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { preDeduct } from "@/lib/credits/service";
import { createJob, processGeoReportJob } from "@/lib/jobs/service";

export async function generateReport(clientId: string) {
  const session = await requireWritableTenantSession();
  requirePermission(session.user.roles, "report.generate");
  const tenantId = session.user.tenantId;
  const operatorId = session.user.id;

  const [profile] = await db
    .select()
    .from(clientProfiles)
    .where(
      and(
        eq(clientProfiles.clientId, clientId),
        eq(clientProfiles.tenantId, tenantId)
      )
    )
    .limit(1);

  if (!profile) {
    throw new Error("客户档案不存在，请先完善客户信息");
  }

  const reportId = crypto.randomUUID();
  await preDeduct(tenantId, "geo_report", operatorId, reportId);

  const [latest] = await db
    .select({ version: geoReports.version })
    .from(geoReports)
    .where(
      and(eq(geoReports.clientId, clientId), eq(geoReports.tenantId, tenantId))
    )
    .orderBy(desc(geoReports.version))
    .limit(1);

  const version = (latest?.version ?? 0) + 1;
  const jobId = await createJob(
    tenantId,
    "geo_report",
    { reportId, clientId },
    operatorId
  );

  const now = new Date().toISOString();
  await db.insert(geoReports).values({
    id: reportId,
    tenantId,
    clientId,
    version,
    status: "processing",
    jobId,
    createdAt: now,
  });

  const input = {
    companyName: profile.companyName,
    industry: profile.industry,
    products: profile.products ?? undefined,
    usp: profile.usp ?? undefined,
    targetRegion: profile.targetRegion ?? undefined,
  };

  void processGeoReportJob(jobId, reportId, reportId, input);

  revalidatePath("/reports");
  revalidatePath(`/reports/${reportId}`);

  return { reportId, jobId };
}

export async function listReports(clientId?: string) {
  const session = await requireTenantSession();
  const tenantId = session.user.tenantId;

  const conditions = [eq(geoReports.tenantId, tenantId)];
  if (clientId) {
    conditions.push(eq(geoReports.clientId, clientId));
  }

  return db
    .select({
      id: geoReports.id,
      clientId: geoReports.clientId,
      clientName: clients.name,
      companyName: clientProfiles.companyName,
      version: geoReports.version,
      status: geoReports.status,
      jobId: geoReports.jobId,
      createdAt: geoReports.createdAt,
      completedAt: geoReports.completedAt,
    })
    .from(geoReports)
    .innerJoin(clients, eq(geoReports.clientId, clients.id))
    .leftJoin(
      clientProfiles,
      and(
        eq(clientProfiles.clientId, geoReports.clientId),
        eq(clientProfiles.tenantId, tenantId)
      )
    )
    .where(and(...conditions))
    .orderBy(desc(geoReports.createdAt));
}

export async function getReport(id: string) {
  const session = await requireTenantSession();
  const tenantId = session.user.tenantId;

  const [row] = await db
    .select({
      id: geoReports.id,
      tenantId: geoReports.tenantId,
      clientId: geoReports.clientId,
      clientName: clients.name,
      companyName: clientProfiles.companyName,
      industry: clientProfiles.industry,
      version: geoReports.version,
      status: geoReports.status,
      visibilitySummary: geoReports.visibilitySummary,
      competitorMentions: geoReports.competitorMentions,
      sourceDistribution: geoReports.sourceDistribution,
      recommendations: geoReports.recommendations,
      jobId: geoReports.jobId,
      createdAt: geoReports.createdAt,
      completedAt: geoReports.completedAt,
    })
    .from(geoReports)
    .innerJoin(clients, eq(geoReports.clientId, clients.id))
    .leftJoin(
      clientProfiles,
      and(
        eq(clientProfiles.clientId, geoReports.clientId),
        eq(clientProfiles.tenantId, tenantId)
      )
    )
    .where(and(eq(geoReports.id, id), eq(geoReports.tenantId, tenantId)))
    .limit(1);

  return row ?? null;
}

export type ReportCompareSection = {
  key: string;
  title: string;
  left: string | null;
  right: string | null;
  changed: boolean;
};

export async function compareReports(leftId: string, rightId: string) {
  const session = await requireTenantSession();
  const [left, right] = await Promise.all([
    getReport(leftId),
    getReport(rightId),
  ]);

  if (!left || !right) throw new Error("报告不存在");
  if (left.clientId !== right.clientId) {
    throw new Error("请选择同一客户的报告进行对比");
  }
  if (left.status !== "completed" || right.status !== "completed") {
    throw new Error("仅支持对比已完成的报告");
  }

  const sections: ReportCompareSection[] = [
    {
      key: "visibilitySummary",
      title: "AI 可见度摘要",
      left: left.visibilitySummary,
      right: right.visibilitySummary,
      changed: left.visibilitySummary !== right.visibilitySummary,
    },
    {
      key: "competitorMentions",
      title: "竞品/同类提及",
      left: left.competitorMentions,
      right: right.competitorMentions,
      changed: left.competitorMentions !== right.competitorMentions,
    },
    {
      key: "sourceDistribution",
      title: "信源分布",
      left: left.sourceDistribution,
      right: right.sourceDistribution,
      changed: left.sourceDistribution !== right.sourceDistribution,
    },
    {
      key: "recommendations",
      title: "优化建议",
      left: left.recommendations,
      right: right.recommendations,
      changed: left.recommendations !== right.recommendations,
    },
  ];

  return {
    clientName: left.clientName,
    companyName: left.companyName,
    left: { id: left.id, version: left.version, completedAt: left.completedAt },
    right: { id: right.id, version: right.version, completedAt: right.completedAt },
    sections,
    changedCount: sections.filter((s) => s.changed).length,
  };
}

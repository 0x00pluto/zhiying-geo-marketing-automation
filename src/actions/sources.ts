"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  clients,
  sourceImports,
  sourceRecords,
} from "@/db/schema";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { logAudit } from "@/lib/audit/log";

const now = () => new Date().toISOString();

function mockParseUrl(url: string) {
  const hostname = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return "unknown";
    }
  })();

  return {
    records: [
      {
        title: `${hostname} - 企业介绍`,
        body: `从 ${url} 解析的企业基础信息，包含品牌定位与核心业务描述。`,
        organization: "权威机构",
        department: "市场部",
        product: "核心服务",
        region: "全国",
      },
      {
        title: `${hostname} - 产品服务`,
        body: `从 ${url} 解析的产品与服务详情，涵盖主要 SKU 与特色优势。`,
        organization: "权威机构",
        department: "产品部",
        product: "旗舰产品",
        region: "华东",
      },
    ],
    qualityScore: 72 + Math.floor(Math.random() * 20),
  };
}

export async function listImports() {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "source.manage");

  return db
    .select({
      id: sourceImports.id,
      url: sourceImports.url,
      fileName: sourceImports.fileName,
      clientId: sourceImports.clientId,
      clientName: clients.name,
      status: sourceImports.status,
      qualityScore: sourceImports.qualityScore,
      createdAt: sourceImports.createdAt,
    })
    .from(sourceImports)
    .leftJoin(clients, eq(sourceImports.clientId, clients.id))
    .where(eq(sourceImports.tenantId, session.user.tenantId))
    .orderBy(desc(sourceImports.createdAt));
}

export async function listSourceRecords(importId: string) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "source.manage");

  const [imp] = await db
    .select()
    .from(sourceImports)
    .where(
      and(
        eq(sourceImports.id, importId),
        eq(sourceImports.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  if (!imp) throw new Error("导入记录不存在");

  return db
    .select()
    .from(sourceRecords)
    .where(eq(sourceRecords.importId, importId))
    .orderBy(desc(sourceRecords.createdAt));
}

export async function importSourceUrl(input: {
  url: string;
  clientId?: string;
}) {
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "source.manage");

  const url = input.url.trim();
  if (!url) throw new Error("URL 不能为空");

  const importId = crypto.randomUUID();
  const timestamp = now();

  await db.insert(sourceImports).values({
    id: importId,
    tenantId: session.user.tenantId,
    clientId: input.clientId ?? null,
    url,
    status: "processing",
    createdAt: timestamp,
  });

  await new Promise((r) => setTimeout(r, 1000));

  const parsed = mockParseUrl(url);

  for (const record of parsed.records) {
    await db.insert(sourceRecords).values({
      id: crypto.randomUUID(),
      importId,
      title: record.title,
      body: record.body,
      organization: record.organization,
      department: record.department,
      product: record.product,
      region: record.region,
      publishedAt: timestamp,
      createdAt: timestamp,
    });
  }

  await db
    .update(sourceImports)
    .set({ status: "completed", qualityScore: parsed.qualityScore })
    .where(eq(sourceImports.id, importId));

  await logAudit({
    tenantId: session.user.tenantId,
    userId: session.user.id,
    action: "source.import",
    resource: "source_import",
    resourceId: importId,
    detail: url,
  });

  revalidatePath("/sources");
  return { importId, qualityScore: parsed.qualityScore, recordCount: parsed.records.length };
}

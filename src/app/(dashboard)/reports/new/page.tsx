import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { db } from "@/db";
import { clients, clientProfiles } from "@/db/schema";
import { generateReport } from "@/actions/reports";
import { requireTenantSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/rbac/permissions";
import { PageHeader } from "@/components/shared/page-header";
import { ReportGenerateClient } from "./report-generate-client";

type PageProps = {
  searchParams: Promise<{ clientId?: string }>;
};

export default async function NewReportPage({ searchParams }: PageProps) {
  const { clientId } = await searchParams;
  const session = await requireTenantSession();
  requirePermission(session.user.roles, "report.generate");

  if (!clientId) {
    redirect("/clients");
  }

  const [client] = await db
    .select()
    .from(clients)
    .where(
      and(eq(clients.id, clientId), eq(clients.tenantId, session.user.tenantId))
    )
    .limit(1);

  if (!client) {
    redirect("/clients");
  }

  const [profile] = await db
    .select()
    .from(clientProfiles)
    .where(
      and(
        eq(clientProfiles.clientId, clientId),
        eq(clientProfiles.tenantId, session.user.tenantId)
      )
    )
    .limit(1);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="生成 GEO 诊断报告"
        description={`客户：${profile?.companyName ?? client.name}`}
      />
      <ReportGenerateClient
        clientId={clientId}
        companyName={profile?.companyName ?? client.name}
        hasProfile={!!profile}
        backHref={`/clients/${clientId}`}
      />
    </div>
  );
}

import { listIntegrations, listSyncLogs } from "@/actions/integrations";
import { PageHeader } from "@/components/shared/page-header";
import { IntegrationsClient } from "./integrations-client";

export default async function IntegrationsPage() {
  const [integrations, syncLogs] = await Promise.all([
    listIntegrations(),
    listSyncLogs(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="配置 CRM、官网 CMS 与知识库 API 连接" />
      <IntegrationsClient integrations={integrations} syncLogs={syncLogs} />
    </div>
  );
}

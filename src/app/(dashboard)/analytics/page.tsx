import { getInclusionTrend, listProbeTasks } from "@/actions/probes";
import { listClients } from "@/actions/clients";
import { PageHeader } from "@/components/shared/page-header";
import { AnalyticsDashboard } from "./analytics-client";

export default async function AnalyticsPage() {
  const [trend, tasks, clients] = await Promise.all([
    getInclusionTrend(),
    listProbeTasks(),
    listClients(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="AI 平台品牌收录率监测与自动探测" />
      <AnalyticsDashboard
        trend={trend}
        tasks={tasks}
        clients={clients.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}

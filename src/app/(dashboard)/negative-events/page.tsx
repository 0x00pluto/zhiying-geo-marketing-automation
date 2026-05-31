import { listNegativeEvents } from "@/actions/negative";
import { listClients } from "@/actions/clients";
import { PageHeader } from "@/components/shared/page-header";
import { NegativeEventsClient } from "./negative-events-client";

export default async function NegativeEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ severity?: string }>;
}) {
  const { severity = "all" } = await searchParams;
  const [events, clients] = await Promise.all([
    listNegativeEvents(severity === "all" ? undefined : severity),
    listClients(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="跟踪 AI 平台负面信息与舆情风险" />
      <NegativeEventsClient
        events={events}
        clients={clients.map((c) => ({ id: c.id, name: c.name }))}
        initialSeverity={severity}
      />
    </div>
  );
}

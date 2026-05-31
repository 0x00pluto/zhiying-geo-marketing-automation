import { listImports, listSourceRecords } from "@/actions/sources";
import { listClients } from "@/actions/clients";
import { PageHeader } from "@/components/shared/page-header";
import { SourcesPageClient } from "./sources-client";

export default async function SourcesPage() {
  const [imports, clients] = await Promise.all([listImports(), listClients()]);

  const recordsMap: Record<
    string,
    Awaited<ReturnType<typeof listSourceRecords>>
  > = {};

  for (const imp of imports) {
    if (imp.status === "completed") {
      recordsMap[imp.id] = await listSourceRecords(imp.id);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="从 URL 导入并评估信源质量" />
      <SourcesPageClient
        imports={imports}
        clients={clients.map((c) => ({ id: c.id, name: c.name }))}
        recordsMap={recordsMap}
      />
    </div>
  );
}

import { listFlags } from "@/actions/hallucinations";
import { listClients } from "@/actions/clients";
import { PageHeader } from "@/components/shared/page-header";
import { HallucinationsClient } from "./hallucinations-client";

export default async function HallucinationsPage() {
  const [flags, clients] = await Promise.all([listFlags(), listClients()]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader description="检测 AI 生成内容中的事实性错误并提供修正建议" />
      <HallucinationsClient
        flags={flags}
        clients={clients.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}

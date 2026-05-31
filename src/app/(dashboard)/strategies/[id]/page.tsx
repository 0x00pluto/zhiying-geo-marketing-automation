import { notFound } from "next/navigation";
import { getStrategy } from "@/actions/strategies";
import { StrategyEditor } from "./strategy-editor";

export default async function StrategyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let data;
  try {
    data = await getStrategy(id);
  } catch {
    notFound();
  }

  const { strategy, questions, campaign, client, persona, scenarioMatrix } =
    data;

  return (
    <StrategyEditor
      key={strategy.updatedAt}
      strategyId={strategy.id}
      status={strategy.status}
      persona={persona}
      scenarioMatrix={scenarioMatrix}
      questions={questions}
      campaignName={campaign?.name ?? "未命名目标"}
      clientName={client?.name ?? "—"}
    />
  );
}
